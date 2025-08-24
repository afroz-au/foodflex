import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useWebSocket } from "@/hooks/use-websocket";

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

interface Restaurant {
  id: string;
  name: string;
}

export function OrderTracker() {
  const [countdown, setCountdown] = useState(0);
  const [progress, setProgress] = useState(0);

  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ["/api/orders"],
  });

  // Listen for order status updates via WebSocket
  useWebSocket((message) => {
    if (message.type === "order_status_update") {
      // Refetch orders when status updates
      // The query will automatically update due to real-time sync
    }
  });

  // Find the most recent active order
  const activeOrder = orders.find(order => 
    order.status === "pending" || order.status === "preparing" || order.status === "ready"
  );

  const { data: restaurant } = useQuery<Restaurant>({
    queryKey: ["/api/restaurants", activeOrder?.restaurantId],
    enabled: !!activeOrder?.restaurantId,
  });

  // Update countdown timer
  useEffect(() => {
    if (!activeOrder) return;

    const startTime = new Date(activeOrder.updatedAt).getTime();
    const estimatedDuration = activeOrder.estimatedTime * 60 * 1000; // Convert to milliseconds
    
    const updateCountdown = () => {
      const now = Date.now();
      const elapsed = now - startTime;
      const remaining = Math.max(0, estimatedDuration - elapsed);
      
      setCountdown(Math.floor(remaining / 1000));
      setProgress(Math.min(100, (elapsed / estimatedDuration) * 100));
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    
    return () => clearInterval(interval);
  }, [activeOrder]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "pending": return "Order received";
      case "preparing": return "Preparing your order";
      case "ready": return "Ready for pickup!";
      default: return "Processing order";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "from-warning to-yellow-500";
      case "preparing": return "from-primary to-orange-500";
      case "ready": return "from-accent to-green-500";
      default: return "from-gray-400 to-gray-500";
    }
  };

  if (!activeOrder) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className={`fixed bottom-20 left-0 right-0 bg-gradient-to-r ${getStatusColor(activeOrder.status)} text-white p-4 shadow-lg z-20`}
        data-testid="order-tracker"
      >
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={activeOrder.status === "ready" ? "animate-bounce" : "animate-pulse-slow"}>
                <i className="fas fa-utensils text-2xl"></i>
              </div>
              <div>
                <div className="font-semibold" data-testid="text-order-status">
                  {getStatusText(activeOrder.status)}
                </div>
                <div className="text-sm opacity-90" data-testid="text-restaurant-name">
                  {restaurant?.name || "Restaurant"}
                </div>
              </div>
            </div>
            <div className="text-right">
              {activeOrder.status === "ready" ? (
                <div>
                  <div className="font-bold text-2xl">🎉</div>
                  <div className="text-sm opacity-90">Order Ready!</div>
                </div>
              ) : (
                <div>
                  <div className="font-bold text-2xl" data-testid="text-countdown">
                    {formatTime(countdown)}
                  </div>
                  <div className="text-sm opacity-90">Est. time remaining</div>
                </div>
              )}
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="mt-3 bg-white/20 rounded-full h-2">
            <motion.div 
              className="bg-white rounded-full h-2 transition-all duration-1000"
              style={{ width: `${progress}%` }}
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
