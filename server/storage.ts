import { 
  users, restaurants, menuItems, orders, customerRewards, carts,
  type User, type InsertUser, type Restaurant, type InsertRestaurant,
  type MenuItem, type InsertMenuItem, type Order, type InsertOrder,
  type CustomerRewards, type InsertCustomerRewards, type Cart, type InsertCart
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Restaurants
  getAllRestaurants(): Promise<Restaurant[]>;
  getRestaurant(id: string): Promise<Restaurant | undefined>;
  createRestaurant(restaurant: InsertRestaurant): Promise<Restaurant>;
  
  // Menu Items
  getMenuItemsByRestaurant(restaurantId: string): Promise<MenuItem[]>;
  getMenuItem(id: string): Promise<MenuItem | undefined>;
  createMenuItem(menuItem: InsertMenuItem): Promise<MenuItem>;
  
  // Orders
  getOrder(id: string): Promise<Order | undefined>;
  getOrdersByCustomer(customerId: string): Promise<Order[]>;
  getOrdersByRestaurant(restaurantId: string): Promise<Order[]>;
  getOrdersByStatus(restaurantId: string, status: string): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(orderId: string, status: string, estimatedTime?: number): Promise<Order>;
  
  // Customer Rewards
  getCustomerRewards(customerId: string): Promise<CustomerRewards | undefined>;
  updateCustomerRewards(customerId: string, data: Partial<InsertCustomerRewards>): Promise<CustomerRewards>;
  
  // Cart
  getCart(customerId: string): Promise<Cart | undefined>;
  updateCart(customerId: string, cart: Partial<InsertCart>): Promise<Cart>;
  clearCart(customerId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Restaurants
  async getAllRestaurants(): Promise<Restaurant[]> {
    return await db.select().from(restaurants).where(eq(restaurants.isActive, true));
  }

  async getRestaurant(id: string): Promise<Restaurant | undefined> {
    const [restaurant] = await db.select().from(restaurants).where(eq(restaurants.id, id));
    return restaurant || undefined;
  }

  async createRestaurant(restaurant: InsertRestaurant): Promise<Restaurant> {
    const [newRestaurant] = await db.insert(restaurants).values(restaurant).returning();
    return newRestaurant;
  }

  // Menu Items
  async getMenuItemsByRestaurant(restaurantId: string): Promise<MenuItem[]> {
    return await db.select().from(menuItems)
      .where(and(eq(menuItems.restaurantId, restaurantId), eq(menuItems.isAvailable, true)));
  }

  async getMenuItem(id: string): Promise<MenuItem | undefined> {
    const [item] = await db.select().from(menuItems).where(eq(menuItems.id, id));
    return item || undefined;
  }

  async createMenuItem(menuItem: InsertMenuItem): Promise<MenuItem> {
    const [newItem] = await db.insert(menuItems).values(menuItem).returning();
    return newItem;
  }

  // Orders
  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order || undefined;
  }

  async getOrdersByCustomer(customerId: string): Promise<Order[]> {
    return await db.select().from(orders)
      .where(eq(orders.customerId, customerId))
      .orderBy(desc(orders.createdAt));
  }

  async getOrdersByRestaurant(restaurantId: string): Promise<Order[]> {
    return await db.select().from(orders)
      .where(eq(orders.restaurantId, restaurantId))
      .orderBy(desc(orders.createdAt));
  }

  async getOrdersByStatus(restaurantId: string, status: string): Promise<Order[]> {
    return await db.select().from(orders)
      .where(and(eq(orders.restaurantId, restaurantId), eq(orders.status, status)))
      .orderBy(desc(orders.createdAt));
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order).returning();
    return newOrder;
  }

  async updateOrderStatus(orderId: string, status: string, estimatedTime?: number): Promise<Order> {
    const updateData: any = { status, updatedAt: new Date() };
    if (estimatedTime !== undefined) {
      updateData.estimatedTime = estimatedTime;
    }
    
    const [updatedOrder] = await db.update(orders)
      .set(updateData)
      .where(eq(orders.id, orderId))
      .returning();
    return updatedOrder;
  }

  // Customer Rewards
  async getCustomerRewards(customerId: string): Promise<CustomerRewards | undefined> {
    const [rewards] = await db.select().from(customerRewards)
      .where(eq(customerRewards.customerId, customerId));
    
    if (!rewards) {
      // Create initial rewards record
      const [newRewards] = await db.insert(customerRewards)
        .values({ customerId })
        .returning();
      return newRewards;
    }
    
    return rewards;
  }

  async updateCustomerRewards(customerId: string, data: Partial<InsertCustomerRewards>): Promise<CustomerRewards> {
    const [rewards] = await db.update(customerRewards)
      .set(data)
      .where(eq(customerRewards.customerId, customerId))
      .returning();
    return rewards;
  }

  // Cart
  async getCart(customerId: string): Promise<Cart | undefined> {
    const [cart] = await db.select().from(carts)
      .where(eq(carts.customerId, customerId));
    
    if (!cart) {
      // Create initial cart
      const [newCart] = await db.insert(carts)
        .values({ customerId, items: [] })
        .returning();
      return newCart;
    }
    
    return cart;
  }

  async updateCart(customerId: string, cartData: Partial<InsertCart>): Promise<Cart> {
    const updateData = { ...cartData, updatedAt: new Date() };
    
    const [cart] = await db.update(carts)
      .set(updateData)
      .where(eq(carts.customerId, customerId))
      .returning();
    return cart;
  }

  async clearCart(customerId: string): Promise<void> {
    await db.update(carts)
      .set({ items: [], restaurantId: null, updatedAt: new Date() })
      .where(eq(carts.customerId, customerId));
  }
}

export const storage = new DatabaseStorage();
