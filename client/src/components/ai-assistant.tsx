import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface Message {
  id: string;
  type: "user" | "ai";
  content: string;
  timestamp: Date;
  recommendations?: FoodRecommendation[];
}

interface FoodRecommendation {
  menuItemId: string;
  name: string;
  restaurant: string;
  price: string;
  reason: string;
  imageUrl: string;
}

export function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      type: "ai",
      content: "Hi! I'm your AI food assistant. Tell me what you're craving and I'll recommend the perfect dishes from nearby restaurants! 🍕🌮🍜",
      timestamp: new Date(),
    },
  ]);
  const { toast } = useToast();

  const { data: restaurants = [] } = useQuery<any[]>({
    queryKey: ["/api/restaurants"],
  });

  const recommendationMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await apiRequest("POST", "/api/ai/recommend", {
        query,
        restaurantIds: restaurants.map((r: any) => r.id),
      });
      return response.json();
    },
    onSuccess: (data) => {
      const aiMessage: Message = {
        id: Date.now().toString(),
        type: "ai",
        content: "Perfect! I found some amazing options for you:",
        timestamp: new Date(),
        recommendations: data.recommendations,
      };
      setMessages(prev => [...prev, aiMessage]);
    },
    onError: (error: any) => {
      const errorMessage: Message = {
        id: Date.now().toString(),
        type: "ai",
        content: "Sorry, I'm having trouble getting recommendations right now. Please try again!",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    },
  });

  const addToCartMutation = useMutation({
    mutationFn: async (data: { menuItemId: string; restaurantId: string }) => {
      // Find the restaurant for this menu item
      const restaurant = restaurants.find((r: any) => r.id === data.restaurantId);
      if (!restaurant) throw new Error("Restaurant not found");
      
      const response = await apiRequest("POST", "/api/cart/add", {
        menuItemId: data.menuItemId,
        restaurantId: data.restaurantId,
        quantity: 1,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Added to Cart",
        description: "Item has been added to your cart",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add item to cart",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: message,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setMessage("");

    // Get AI recommendations
    recommendationMutation.mutate(message);
  };

  const handleAddToCart = (recommendation: FoodRecommendation) => {
    // Find restaurant ID for this recommendation
    const restaurant = restaurants.find((r: any) => r.name === recommendation.restaurant);
    if (restaurant) {
      addToCartMutation.mutate({
        menuItemId: recommendation.menuItemId,
        restaurantId: restaurant.id,
      });
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="fixed bottom-6 right-6 z-50"
        data-testid="ai-assistant-fab"
      >
        <Button
          onClick={() => setIsOpen(true)}
          className="w-16 h-16 rounded-full shadow-lg hover:shadow-xl transition-all transform hover:scale-105 bg-gradient-to-r from-purple-500 to-pink-500 text-white"
          data-testid="button-open-ai-chat"
        >
          <i className="fas fa-robot text-2xl"></i>
        </Button>
      </motion.div>

      {/* Chat Modal */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md h-[600px] flex flex-col p-0">
          <DialogHeader className="p-4 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                <i className="fas fa-robot text-white"></i>
              </div>
              <div>
                <DialogTitle>AI Food Assistant</DialogTitle>
                <p className="text-xs text-gray-600">Ask me for food recommendations!</p>
              </div>
            </div>
          </DialogHeader>
          
          {/* Messages */}
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start space-x-3 ${
                    msg.type === "user" ? "justify-end" : ""
                  }`}
                >
                  {msg.type === "ai" && (
                    <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <i className="fas fa-robot text-white text-sm"></i>
                    </div>
                  )}
                  
                  <div className={`max-w-xs ${msg.type === "user" ? "order-first" : ""}`}>
                    <div className={`rounded-2xl px-4 py-2 ${
                      msg.type === "user" 
                        ? "bg-primary text-white" 
                        : "bg-gray-100 text-gray-900"
                    }`}>
                      <p className="text-sm">{msg.content}</p>
                    </div>
                    
                    {/* Recommendations */}
                    {msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="mt-2 space-y-2">
                        {msg.recommendations.map((rec, index) => (
                          <Card key={index} className="border border-gray-200">
                            <CardContent className="p-3">
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-medium text-sm">{rec.name}</span>
                                <span className="text-primary font-bold text-sm">₹{rec.price}</span>
                              </div>
                              <p className="text-xs text-gray-600 mb-2">
                                From {rec.restaurant}
                              </p>
                              <p className="text-xs text-gray-700 mb-2">{rec.reason}</p>
                              <Button
                                size="sm"
                                onClick={() => handleAddToCart(rec)}
                                disabled={addToCartMutation.isPending}
                                className="gradient-primary text-white w-full"
                                data-testid={`button-add-recommendation-${index}`}
                              >
                                {addToCartMutation.isPending ? "Adding..." : "Add to Cart"}
                              </Button>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  {msg.type === "user" && (
                    <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                      <i className="fas fa-user text-gray-600 text-sm"></i>
                    </div>
                  )}
                </div>
              ))}
              
              {recommendationMutation.isPending && (
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <i className="fas fa-robot text-white text-sm"></i>
                  </div>
                  <div className="bg-gray-100 rounded-2xl px-4 py-2 max-w-xs">
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-500"></div>
                      <p className="text-sm">Finding perfect recommendations...</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
          
          {/* Input */}
          <div className="p-4 border-t border-gray-200">
            <form onSubmit={handleSendMessage} className="flex space-x-2">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe what you're craving..."
                className="flex-1 rounded-2xl"
                disabled={recommendationMutation.isPending}
                data-testid="input-ai-message"
              />
              <Button
                type="submit"
                disabled={!message.trim() || recommendationMutation.isPending}
                className="gradient-primary text-white rounded-2xl"
                data-testid="button-send-message"
              >
                <i className="fas fa-paper-plane"></i>
              </Button>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
