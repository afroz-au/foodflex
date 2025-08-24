import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface CartItem {
  menuItemId: string;
  name: string;
  price: string;
  quantity: number;
}

interface Cart {
  id: string;
  customerId: string;
  restaurantId: string | null;
  items: CartItem[];
  updatedAt: string;
}

interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: string;
  prepTime: string;
  deliveryFee: string;
  imageUrl: string;
}

export function CartFooter() {
  const [, setLocation] = useLocation();
  const [showCart, setShowCart] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: cart } = useQuery<Cart>({
    queryKey: ["/api/cart"],
  });

  const { data: restaurant } = useQuery<Restaurant>({
    queryKey: ["/api/restaurants", cart?.restaurantId],
    enabled: !!cart?.restaurantId,
  });

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/orders", {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
      setShowCart(false);
      toast({
        title: "Order Placed!",
        description: "Your order has been placed successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to place order",
        variant: "destructive",
      });
    },
  });

  const clearCartMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/cart/clear");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      setShowCart(false);
      toast({
        title: "Cart Cleared",
        description: "All items have been removed from your cart",
      });
    },
  });

  if (!cart || !cart.items || cart.items.length === 0) {
    return null;
  }

  const items = cart.items as CartItem[];
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
  const deliveryFee = restaurant ? parseFloat(restaurant.deliveryFee) : 2.99;
  const total = subtotal + deliveryFee;

  const handleCheckout = () => {
    createOrderMutation.mutate();
  };

  const handleClearCart = () => {
    clearCartMutation.mutate();
  };

  return (
    <>
      {/* Cart Footer - More prominent display */}
      <AnimatePresence>
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-primary to-orange-500 text-white p-4 shadow-xl z-30"
          data-testid="cart-footer"
        >
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-white text-primary rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold animate-pulse">
                {itemCount}
              </div>
              <div>
                <div className="font-semibold text-white" data-testid="text-restaurant-name">
                  {restaurant?.name || "Restaurant"}
                </div>
                <div className="text-xs text-white/80">
                  {itemCount} item{itemCount > 1 ? 's' : ''} in cart
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="font-bold text-xl text-white" data-testid="text-cart-total">
                  ₹{subtotal.toFixed(0)}
                </div>
                <div className="text-xs text-white/80">+ ₹{deliveryFee.toFixed(0)} delivery</div>
              </div>
              <Dialog open={showCart} onOpenChange={setShowCart}>
                <DialogTrigger asChild>
                  <Button 
                    className="bg-white text-primary hover:bg-gray-100 font-bold px-6 py-2 shadow-lg transition-all"
                    data-testid="button-view-cart"
                  >
                    View Cart
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Your Cart</DialogTitle>
                  </DialogHeader>
                  
                  <div className="space-y-4">
                    {/* Cart Items */}
                    <div className="space-y-3">
                      {items.map((item, index) => (
                        <div 
                          key={index}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                          data-testid={`cart-item-${index}`}
                        >
                          <div>
                            <h4 className="font-medium">{item.name}</h4>
                            <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                          </div>
                          <span className="font-semibold">
                            ₹{(parseFloat(item.price) * item.quantity).toFixed(0)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Order Summary */}
                    <div className="border-t pt-4 space-y-2">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>₹{subtotal.toFixed(0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Delivery Fee</span>
                        <span>₹{deliveryFee.toFixed(0)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-lg border-t pt-2">
                        <span>Total</span>
                        <span>₹{total.toFixed(0)}</span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex space-x-3">
                      <Button
                        variant="outline"
                        onClick={handleClearCart}
                        disabled={clearCartMutation.isPending}
                        className="flex-1"
                        data-testid="button-clear-cart"
                      >
                        Clear Cart
                      </Button>
                      <Button
                        onClick={handleCheckout}
                        disabled={createOrderMutation.isPending}
                        className="flex-1 gradient-primary"
                        data-testid="button-checkout"
                      >
                        {createOrderMutation.isPending ? "Placing Order..." : `Checkout ₹${total.toFixed(0)}`}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  );
}
