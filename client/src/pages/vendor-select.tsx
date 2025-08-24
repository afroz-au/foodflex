import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: string;
  imageUrl: string;
}

export default function VendorSelectPage() {
  const [, setLocation] = useLocation();

  const { data: restaurants = [], isLoading } = useQuery<Restaurant[]>({
    queryKey: ["/api/restaurants"],
  });

  const handleRestaurantSelect = (restaurantId: string) => {
    setLocation(`/vendor/${restaurantId}`);
  };

  const handleGoBack = () => {
    setLocation("/onboarding");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading restaurants...</p>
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
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <h1 className="text-xl font-bold text-secondary">Select Your Restaurant</h1>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {restaurants.map((restaurant, index) => (
            <motion.div
              key={restaurant.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
            >
              <Card 
                className="overflow-hidden hover:shadow-xl transition-all cursor-pointer"
                onClick={() => handleRestaurantSelect(restaurant.id)}
                data-testid={`card-restaurant-${restaurant.id}`}
              >
                <img 
                  src={restaurant.imageUrl} 
                  alt={restaurant.name}
                  className="w-full h-48 object-cover"
                />
                <CardContent className="p-4">
                  <h3 className="font-bold text-lg text-secondary mb-2">{restaurant.name}</h3>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">{restaurant.cuisine}</span>
                    <div className="flex items-center space-x-1">
                      <i className="fas fa-star text-yellow-500"></i>
                      <span className="font-semibold">{restaurant.rating}</span>
                    </div>
                  </div>
                  <Button 
                    className="w-full mt-4 gradient-primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRestaurantSelect(restaurant.id);
                    }}
                  >
                    Manage This Restaurant
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}