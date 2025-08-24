import { useRoute, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useWebSocket } from "@/hooks/use-websocket";
import { ArrowLeft, Bell } from "lucide-react";
import { useEffect, useState } from "react";

interface Order {
  id: string;
  customerId: string;
  restaurantId: string;
  status: string;
  total: string;
  items: Array<{
    menuItemId: string;
    name: string;
    price: string;
    quantity: number;
  }>;
  estimatedTime: number;
  createdAt: string;
  updatedAt: string;
}

export default function VendorDashboardPage() {
  const [, params] = useRoute("/vendor/:restaurantId");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const [newOrdersCount, setNewOrdersCount] = useState(0);

  const restaurantId = params?.restaurantId!;

  // WebSocket for real-time order updates
  const { sendMessage } = useWebSocket((message) => {
    console.log('Vendor WebSocket message:', message);
    if (message.type === 'new_order') {
      const orderRestaurantId = message.order?.restaurantId;
      console.log(`Comparing order restaurant ${orderRestaurantId} with vendor restaurant ${restaurantId}`);
      
      if (orderRestaurantId === restaurantId) {
        // Refresh orders when new order comes in for this restaurant
        queryClient.invalidateQueries({ queryKey: ["/api/vendor/orders", restaurantId] });
        
        // Show notification
        toast({
          title: "New Order Received!",
          description: `Order #${message.order.id.slice(-8)} - ₹${message.order.total}`,
          duration: 5000,
        });
        
        // Increment new orders counter
        setNewOrdersCount(prev => prev + 1);
      }
    }
  });

  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ["/api/vendor/orders", restaurantId],
    enabled: !!restaurantId,
  });

  const updateOrderMutation = useMutation({
    mutationFn: async (data: { orderId: string; status: string; estimatedTime?: number }) => {
      const response = await apiRequest("PATCH", `/api/vendor/orders/${data.orderId}/status`, {
        status: data.status,
        estimatedTime: data.estimatedTime,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendor/orders", restaurantId] });
      toast({
        title: "Order Updated",
        description: "Order status has been updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update order",
        variant: "destructive",
      });
    },
  });

  const handleStatusUpdate = (orderId: string, status: string, estimatedTime?: number) => {
    updateOrderMutation.mutate({ orderId, status, estimatedTime });
  };

  const addTime = (orderId: string) => {
    handleStatusUpdate(orderId, "preparing", 5); // Add 5 minutes
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-warning text-warning-foreground";
      case "preparing": return "bg-primary text-primary-foreground";
      case "ready": return "bg-accent text-accent-foreground";
      case "completed": return "bg-secondary text-secondary-foreground";
      default: return "bg-gray-500 text-white";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending": return "fas fa-clock";
      case "preparing": return "fas fa-utensils";
      case "ready": return "fas fa-check-circle";
      case "completed": return "fas fa-archive";
      default: return "fas fa-question";
    }
  };

  const pendingOrders = orders.filter(order => order.status === "pending");
  const preparingOrders = orders.filter(order => order.status === "preparing");
  const readyOrders = orders.filter(order => order.status === "ready");
  const completedOrders = orders.filter(order => order.status === "completed");

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getCustomerName = (customerId: string) => {
    // Extract name from email (everything before @)
    return customerId.split('@')[0] || customerId;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/vendor-select" className="text-gray-600 hover:text-primary transition-colors">
                <ArrowLeft className="h-6 w-6" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-secondary">Vendor Dashboard</h1>
                <p className="text-gray-600">Restaurant Management</p>
              </div>
              {newOrdersCount > 0 && (
                <div className="flex items-center space-x-2 bg-orange-100 text-orange-800 px-3 py-1 rounded-full animate-pulse">
                  <Bell className="h-4 w-4" />
                  <span className="text-sm font-medium">{newOrdersCount} new order{newOrdersCount > 1 ? 's' : ''}</span>
                </div>
              )}
            </div>
            <div className="flex items-center space-x-4">
              <div 
                className="gradient-accent text-white px-4 py-2 rounded-2xl cursor-pointer"
                onClick={() => setNewOrdersCount(0)}
              >
                <span className="font-bold">{orders.length}</span> orders today
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                data-testid="button-logout"
              >
                <i className="fas fa-sign-out-alt mr-2"></i>
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        <motion.div 
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Incoming Orders */}
          <Card className="ios-shadow">
            <CardContent className="p-6">
              <h2 className="text-xl font-bold text-secondary mb-4 flex items-center">
                <i className="fas fa-clock text-warning mr-2"></i>
                Incoming Orders ({pendingOrders.length})
              </h2>
              
              <div className="space-y-4">
                {pendingOrders.map((order) => (
                  <Card key={order.id} className="border border-orange-200 bg-orange-50">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-lg">#{order.id.slice(-4)}</span>
                        <Badge className={getStatusColor(order.status)}>
                          {order.status}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <p className="text-gray-600">
                          Order • {formatTime(order.createdAt)}
                        </p>
                        <p className="text-blue-600 font-medium">
                          {getCustomerName(order.customerId)}
                        </p>
                      </div>
                      <div className="text-sm space-y-1 mb-3">
                        {order.items.map((item, index) => (
                          <div key={index}>
                            {item.quantity}x {item.name}
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-primary">₹{order.total}</span>
                        <Button
                          onClick={() => handleStatusUpdate(order.id, "preparing")}
                          className="gradient-accent text-white"
                          disabled={updateOrderMutation.isPending}
                          data-testid={`button-start-prep-${order.id}`}
                        >
                          Start Prep
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                
                {pendingOrders.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <i className="fas fa-inbox text-3xl mb-2"></i>
                    <p>No pending orders</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Preparing Orders */}
          <Card className="ios-shadow">
            <CardContent className="p-6">
              <h2 className="text-xl font-bold text-secondary mb-4 flex items-center">
                <i className="fas fa-utensils text-primary mr-2"></i>
                Preparing ({preparingOrders.length})
              </h2>
              
              <div className="space-y-4">
                {preparingOrders.map((order) => (
                  <Card key={order.id} className="border border-blue-200 bg-blue-50">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-lg">#{order.id.slice(-4)}</span>
                        <Badge className={getStatusColor(order.status)}>
                          {order.status}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <p className="text-gray-600">
                          Started {formatTime(order.updatedAt)}
                        </p>
                        <p className="text-blue-600 font-medium">
                          {getCustomerName(order.customerId)}
                        </p>
                      </div>
                      <div className="text-sm space-y-1 mb-3">
                        {order.items.map((item, index) => (
                          <div key={index}>
                            {item.quantity}x {item.name}
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-bold text-primary">₹{order.total}</span>
                        <div className="text-right">
                          <div className="text-sm text-gray-600">Est. ready in</div>
                          <div className="font-bold text-lg">{order.estimatedTime} min</div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          onClick={() => handleStatusUpdate(order.id, "ready")}
                          className="flex-1 gradient-accent text-white"
                          disabled={updateOrderMutation.isPending}
                          data-testid={`button-ready-${order.id}`}
                        >
                          Ready for Pickup
                        </Button>
                        <Button
                          onClick={() => addTime(order.id)}
                          variant="outline"
                          size="sm"
                          disabled={updateOrderMutation.isPending}
                          data-testid={`button-add-time-${order.id}`}
                        >
                          +5 min
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                
                {preparingOrders.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <i className="fas fa-utensils text-3xl mb-2"></i>
                    <p>No orders being prepared</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Ready for Pickup */}
          <Card className="ios-shadow">
            <CardContent className="p-6">
              <h2 className="text-xl font-bold text-secondary mb-4 flex items-center">
                <i className="fas fa-check-circle text-accent mr-2"></i>
                Ready for Pickup ({readyOrders.length})
              </h2>
              
              <div className="space-y-4">
                {readyOrders.map((order) => (
                  <Card key={order.id} className="border border-green-200 bg-green-50">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-lg">#{order.id.slice(-4)}</span>
                        <Badge className={getStatusColor(order.status)}>
                          {order.status}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <p className="text-gray-600">
                          Ready {formatTime(order.updatedAt)}
                        </p>
                        <p className="text-blue-600 font-medium">
                          {getCustomerName(order.customerId)}
                        </p>
                      </div>
                      <div className="text-sm space-y-1 mb-3">
                        {order.items.map((item, index) => (
                          <div key={index}>
                            {item.quantity}x {item.name}
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-bold text-primary">₹{order.total}</span>
                        <div className="text-center">
                          <div className="text-2xl">🎉</div>
                          <div className="text-xs text-accent font-medium">Order Ready!</div>
                        </div>
                      </div>
                      <Button
                        onClick={() => handleStatusUpdate(order.id, "completed")}
                        className="w-full bg-secondary text-white hover:bg-gray-800"
                        disabled={updateOrderMutation.isPending}
                        data-testid={`button-complete-${order.id}`}
                      >
                        Mark as Completed
                      </Button>
                    </CardContent>
                  </Card>
                ))}
                
                {readyOrders.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <i className="fas fa-check-circle text-3xl mb-2"></i>
                    <p>No orders ready for pickup</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
