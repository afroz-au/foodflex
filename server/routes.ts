import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { storage } from "./storage";
import { z } from "zod";
import { 
  registerSchema, 
  loginSchema, 
  insertOrderSchema,
  insertMenuItemSchema,
  insertRestaurantSchema 
} from "@shared/schema";
import { generateFoodRecommendations } from "./services/gemini";

const JWT_SECRET = process.env.JWT_SECRET || "your-jwt-secret-key";

// Middleware to verify JWT token
const authenticateToken = async (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = await storage.getUser(decoded.userId);
    if (!user) {
      return res.status(401).json({ message: 'Invalid token' });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Invalid token' });
  }
};

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const clients = new Map<string, WebSocket>();

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url!, `http://${req.headers.host}`);
    const token = url.searchParams.get('token');
    
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        clients.set(decoded.userId, ws);
        
        ws.on('close', () => {
          clients.delete(decoded.userId);
        });
      } catch (error) {
        ws.close();
      }
    }
  });

  // Broadcast to specific user
  const sendToUser = (userId: string, data: any) => {
    const client = clients.get(userId);
    if (client && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  };

  // Auth routes
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { email, password, role } = registerSchema.parse(req.body);
      
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        role,
      });

      const token = jwt.sign({ userId: user.id }, JWT_SECRET);
      res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
    } catch (error) {
      res.status(400).json({ message: 'Invalid registration data' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const token = jwt.sign({ userId: user.id }, JWT_SECRET);
      res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
    } catch (error) {
      res.status(400).json({ message: 'Invalid login data' });
    }
  });

  // Get current user route
  app.get('/api/auth/me', authenticateToken, async (req: any, res) => {
    try {
      res.json({
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
      });
    } catch (error) {
      res.status(500).json({ message: 'Failed to get user info' });
    }
  });

  // Restaurant routes
  app.get('/api/restaurants', async (req, res) => {
    try {
      const restaurants = await storage.getAllRestaurants();
      res.json(restaurants);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch restaurants' });
    }
  });

  app.get('/api/restaurants/:id', async (req, res) => {
    try {
      const restaurant = await storage.getRestaurant(req.params.id);
      if (!restaurant) {
        return res.status(404).json({ message: 'Restaurant not found' });
      }
      res.json(restaurant);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch restaurant' });
    }
  });

  app.get('/api/restaurants/:id/menu', async (req, res) => {
    try {
      const menuItems = await storage.getMenuItemsByRestaurant(req.params.id);
      res.json(menuItems);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch menu items' });
    }
  });

  // Cart routes
  app.get('/api/cart', authenticateToken, async (req: any, res) => {
    try {
      const cart = await storage.getCart(req.user.id);
      res.json(cart);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch cart' });
    }
  });

  app.post('/api/cart/add', authenticateToken, async (req: any, res) => {
    try {
      const { menuItemId, restaurantId, quantity = 1 } = req.body;
      
      const menuItem = await storage.getMenuItem(menuItemId);
      if (!menuItem) {
        return res.status(404).json({ message: 'Menu item not found' });
      }

      const cart = await storage.getCart(req.user.id);
      const currentItems = cart?.items as any[] || [];
      
      // Check if cart has items from different restaurant
      if (cart?.restaurantId && cart.restaurantId !== restaurantId) {
        return res.status(400).json({ 
          message: 'Cannot add items from different restaurants. Clear cart first.' 
        });
      }

      // Find existing item or add new one
      const existingItemIndex = currentItems.findIndex(item => item.menuItemId === menuItemId);
      
      if (existingItemIndex >= 0) {
        currentItems[existingItemIndex].quantity += quantity;
      } else {
        currentItems.push({
          menuItemId,
          name: menuItem.name,
          price: menuItem.price,
          quantity,
        });
      }

      const updatedCart = await storage.updateCart(req.user.id, {
        restaurantId,
        items: currentItems,
      });

      res.json(updatedCart);
    } catch (error) {
      res.status(500).json({ message: 'Failed to add item to cart' });
    }
  });

  app.delete('/api/cart/clear', authenticateToken, async (req: any, res) => {
    try {
      await storage.clearCart(req.user.id);
      res.json({ message: 'Cart cleared' });
    } catch (error) {
      res.status(500).json({ message: 'Failed to clear cart' });
    }
  });

  // Order routes
  app.post('/api/orders', authenticateToken, async (req: any, res) => {
    try {
      const cart = await storage.getCart(req.user.id);
      if (!cart || !cart.items || (cart.items as any[]).length === 0) {
        return res.status(400).json({ message: 'Cart is empty' });
      }

      const items = cart.items as any[];
      const total = items.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);

      const order = await storage.createOrder({
        customerId: req.user.id,
        restaurantId: cart.restaurantId!,
        total: total.toString(),
        items: cart.items,
        status: 'pending',
      });

      // Clear cart after order
      await storage.clearCart(req.user.id);

      // Update customer rewards
      const rewards = await storage.getCustomerRewards(req.user.id);
      if (rewards) {
        const newCount = rewards.weeklyOrderCount + 1;
        let newBalance = parseFloat(rewards.giftCardBalance);
        
        // Award gift card if goal reached
        if (newCount >= rewards.weeklyGoal) {
          newBalance += 500; // ₹500 reward
        }

        await storage.updateCustomerRewards(req.user.id, {
          weeklyOrderCount: newCount,
          giftCardBalance: newBalance.toString(),
        });
      }

      // Notify restaurant via WebSocket
      const restaurant = await storage.getRestaurant(cart.restaurantId!);
      if (restaurant && wss) {
        // Broadcast to all connected clients immediately
        wss.clients.forEach(client => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
              type: 'new_order',
              order: {
                ...order,
                restaurantId: cart.restaurantId,
              },
              restaurant,
            }));
          }
        });
        console.log(`Broadcasted new order ${order.id} for restaurant ${restaurant.name} to ${wss.clients.size} clients`);
      }

      res.json(order);
    } catch (error) {
      res.status(500).json({ message: 'Failed to create order' });
    }
  });

  app.get('/api/orders', authenticateToken, async (req: any, res) => {
    try {
      const orders = await storage.getOrdersByCustomer(req.user.id);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch orders' });
    }
  });

  app.get('/api/orders/:id', authenticateToken, async (req: any, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }
      
      // Check if user owns this order or is vendor for this restaurant
      if (order.customerId !== req.user.id && req.user.role !== 'vendor') {
        return res.status(403).json({ message: 'Access denied' });
      }
      
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch order' });
    }
  });

  // Vendor routes
  app.get('/api/vendor/orders/:restaurantId', authenticateToken, async (req: any, res) => {
    try {
      if (req.user.role !== 'vendor') {
        return res.status(403).json({ message: 'Vendor access required' });
      }
      
      const orders = await storage.getOrdersByRestaurant(req.params.restaurantId);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch vendor orders' });
    }
  });

  app.patch('/api/vendor/orders/:id/status', authenticateToken, async (req: any, res) => {
    try {
      if (req.user.role !== 'vendor') {
        return res.status(403).json({ message: 'Vendor access required' });
      }

      const { status, estimatedTime } = req.body;
      const order = await storage.updateOrderStatus(req.params.id, status, estimatedTime);

      // Notify customer via WebSocket
      sendToUser(order.customerId, {
        type: 'order_status_update',
        order,
      });

      res.json(order);
    } catch (error) {
      res.status(500).json({ message: 'Failed to update order status' });
    }
  });

  // Customer rewards route
  app.get('/api/rewards', authenticateToken, async (req: any, res) => {
    try {
      const rewards = await storage.getCustomerRewards(req.user.id);
      res.json(rewards);
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch rewards' });
    }
  });

  // AI Assistant route
  app.post('/api/ai/recommend', authenticateToken, async (req: any, res) => {
    try {
      const { query, restaurantIds } = req.body;
      
      if (!query) {
        return res.status(400).json({ message: 'Query is required' });
      }

      const recommendations = await generateFoodRecommendations(query, restaurantIds);
      res.json({ recommendations });
    } catch (error) {
      console.error('AI recommendation error:', error);
      
      // Fallback mock responses if Gemini fails
      const mockRecommendations = [
        {
          menuItemId: 'mock-1',
          name: 'Spicy Pepperoni Pizza',
          restaurant: 'Mama\'s Italian Kitchen',
          price: '18.95',
          reason: 'Perfect combination of cheese and spice you\'re looking for!',
          imageUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002',
        },
      ];
      
      res.json({ recommendations: mockRecommendations });
    }
  });

  return httpServer;
}
