import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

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

export default function OrderHistoryPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ["/api/orders"],
  });

  const reorderMutation = useMutation({
    mutationFn: async (order: Order) => {
      // Clear current cart first
      await apiRequest("DELETE", "/api/cart/clear");
      
      // Add each item from the order to cart
      for (const item of order.items) {
        await apiRequest("POST", "/api/cart/add", {
          menuItemId: item.menuItemId,
          restaurantId: order.restaurantId,
          quantity: item.quantity,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Items Added to Cart",
        description: "Previous order items have been added to your cart",
      });
      setLocation("/customer");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reorder",
        variant: "destructive",
      });
    },
  });

  const handleGoBack = () => {
    setLocation("/customer");
  };

  const handleReorder = (order: Order) => {
    reorderMutation.mutate(order);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-warning text-warning-foreground";
      case "preparing": return "bg-primary text-primary-foreground";
      case "ready": return "bg-accent text-accent-foreground";
      case "completed": return "bg-secondary text-secondary-foreground";
      case "cancelled": return "bg-destructive text-destructive-foreground";
      default: return "bg-gray-500 text-white";
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading order history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleGoBack}
              data-testid="button-back"
            >
              <i className="fas fa-arrow-left text-xl"></i>
            </Button>
            <h1 className="text-xl font-bold text-secondary">Order History</h1>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        {orders.length === 0 ? (
          <div className="text-center py-12">
            <i className="fas fa-receipt text-4xl text-gray-400 mb-4"></i>
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No orders yet</h3>
            <p className="text-gray-500 mb-6">Start ordering from your favorite restaurants!</p>
            <Button onClick={handleGoBack} className="gradient-primary">
              Browse Restaurants
            </Button>
          </div>
        ) : (
          <motion.div 
            className="space-y-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {orders.map((order, index) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
              >
                <Card className="ios-shadow hover:shadow-lg transition-all">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-bold text-lg" data-testid={`text-order-id-${order.id}`}>
                          Order #{order.id.slice(-4)}
                        </h3>
                        <p className="text-gray-600 text-sm">
                          {formatDate(order.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge className={`${getStatusColor(order.status)} mb-1`}>
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </Badge>
                        <p className="text-lg font-bold text-primary">
                          ₹{order.total}
                        </p>
                      </div>
                    </div>
                    
                    <div className="border-t border-gray-200 pt-4">
                      <div className="space-y-2 mb-4">
                        {order.items.map((item, itemIndex) => (
                          <div 
                            key={itemIndex} 
                            className="flex justify-between text-sm"
                            data-testid={`text-item-${order.id}-${itemIndex}`}
                          >
                            <span>{item.quantity}x {item.name}</span>
                            <span>₹{(parseFloat(item.price) * item.quantity).toFixed(0)}</span>
                          </div>
                        ))}
                      </div>
                      
                      <div className="flex space-x-3">
                        <Button
                          onClick={() => handleReorder(order)}
                          disabled={reorderMutation.isPending}
                          className="flex-1 gradient-primary"
                          data-testid={`button-reorder-${order.id}`}
                        >
                          {reorderMutation.isPending ? "Adding to Cart..." : "Reorder"}
                        </Button>
                        <Button
                          variant="outline"
                          className="flex-1"
                          data-testid={`button-rate-${order.id}`}
                        >
                          Rate Order
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        )}
      </main>
    </div>
  );
}
