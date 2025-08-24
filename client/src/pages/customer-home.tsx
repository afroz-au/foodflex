import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RewardsWidget } from "@/components/rewards-widget";
import { CartFooter } from "@/components/cart-footer";
import { OrderTracker } from "@/components/order-tracker";
import { useAuth } from "@/hooks/use-auth";
import { ArrowLeft } from "lucide-react";

interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: string;
  prepTime: string;
  deliveryFee: string;
  imageUrl: string;
  isActive: boolean;
}

export default function CustomerHomePage() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("Mumbai");
  const [selectedMall, setSelectedMall] = useState("Phoenix MarketCity");
  const { user, logout } = useAuth();

  const cities = [
    { name: "Mumbai", malls: ["Phoenix MarketCity", "Palladium Mall", "R City Mall"] },
    { name: "Delhi", malls: ["Select City Walk", "DLF Mall of India", "Ambience Mall"] },
    { name: "Bangalore", malls: ["UB City Mall", "Forum Mall", "Phoenix Marketcity"] },
    { name: "Chennai", malls: ["Express Avenue", "Phoenix MarketCity", "Forum Vijaya Mall"] },
    { name: "Hyderabad", malls: ["Inorbit Mall", "Forum Sujana Mall", "GVK One Mall"] },
    { name: "Pune", malls: ["Phoenix MarketCity", "Amanora Mall", "Westend Mall"] },
  ];

  const currentCityData = cities.find(city => city.name === selectedCity) || cities[0];

  const { data: restaurants = [], isLoading } = useQuery<Restaurant[]>({
    queryKey: ["/api/restaurants"],
  });

  const filteredRestaurants = restaurants.filter(restaurant =>
    restaurant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    restaurant.cuisine.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleRestaurantClick = (restaurantId: string) => {
    setLocation(`/menu/${restaurantId}`);
  };

  const handleOrderHistory = () => {
    setLocation("/orders");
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
      {/* Navigation Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/onboarding" className="text-gray-600 hover:text-primary transition-colors">
                <ArrowLeft className="h-6 w-6" />
              </Link>
              <h1 className="text-2xl font-bold text-primary">FoodFlex</h1>
              <div className="hidden md:flex items-center space-x-4">
                <div className="flex items-center space-x-2 text-gray-600">
                  <i className="fas fa-map-marker-alt"></i>
                  <select 
                    value={selectedCity} 
                    onChange={(e) => {
                      setSelectedCity(e.target.value);
                      const newCityData = cities.find(city => city.name === e.target.value);
                      setSelectedMall(newCityData?.malls[0] || "");
                    }}
                    className="bg-transparent border-none outline-none font-medium cursor-pointer"
                  >
                    {cities.map(city => (
                      <option key={city.name} value={city.name}>{city.name}</option>
                    ))}
                  </select>
                </div>
                <div className="text-gray-600">
                  <select 
                    value={selectedMall} 
                    onChange={(e) => setSelectedMall(e.target.value)}
                    className="bg-transparent border-none outline-none cursor-pointer"
                  >
                    {currentCityData.malls.map(mall => (
                      <option key={mall} value={mall}>{mall}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <RewardsWidget />
              
              <div className="flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleOrderHistory}
                  data-testid="button-order-history"
                >
                  <i className="fas fa-history mr-2"></i>
                  Orders
                </Button>
                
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
          
          {/* Search Bar */}
          <div className="mt-4 relative">
            <Input
              type="text"
              placeholder="Search restaurants or cuisines..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-100 rounded-2xl pl-12 pr-4 py-3 focus:ring-2 focus:ring-primary border-0"
              data-testid="input-search"
            />
            <i className="fas fa-search absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Restaurant Grid */}
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {filteredRestaurants.map((restaurant, index) => (
            <motion.div
              key={restaurant.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
            >
              <Card 
                className="overflow-hidden hover:shadow-xl transition-all cursor-pointer ios-shadow"
                onClick={() => handleRestaurantClick(restaurant.id)}
                data-testid={`card-restaurant-${restaurant.id}`}
              >
                <img 
                  src={restaurant.imageUrl} 
                  alt={restaurant.name}
                  className="w-full h-48 object-cover"
                />
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-lg" data-testid={`text-restaurant-name-${restaurant.id}`}>
                      {restaurant.name}
                    </h3>
                    <span className="bg-accent text-white px-2 py-1 rounded-full text-sm font-medium">
                      {restaurant.rating}
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm mb-3">{restaurant.cuisine}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-primary font-semibold">
                      ₹{restaurant.deliveryFee} delivery
                    </span>
                  </div>
                  <div className="flex justify-center mt-2">
                    <span className="text-gray-400 text-xs">
                      <i className="fas fa-clock mr-1"></i>
                      {restaurant.prepTime}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        {filteredRestaurants.length === 0 && (
          <div className="text-center py-12">
            <i className="fas fa-search text-4xl text-gray-400 mb-4"></i>
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No restaurants found</h3>
            <p className="text-gray-500">Try adjusting your search terms</p>
          </div>
        )}
      </main>

      {/* Components */}
      <CartFooter />
      <OrderTracker />
    </div>
  );
}
