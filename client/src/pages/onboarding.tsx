import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

export default function OnboardingPage() {
  const [, setLocation] = useLocation();
  const [showAuth, setShowAuth] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<"customer" | "vendor">("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  
  const { login, register } = useAuth();
  const { toast } = useToast();

  const handleRoleSelection = (selectedRole: "customer" | "vendor") => {
    setRole(selectedRole);
    setShowAuth(true);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password, role);
      }
      
      if (role === "customer") {
        setLocation("/customer");
      } else {
        // For vendor, redirect to restaurant selection or dashboard
        setLocation("/vendor/restaurant-1"); // In real app, implement restaurant selection
      }
    } catch (error: any) {
      toast({
        title: "Authentication Error",
        description: error.message || "Failed to authenticate",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (showAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="text-center">
                {isLogin ? "Sign In" : "Create Account"} as {role === "customer" ? "Customer" : "Restaurant"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAuth} className="space-y-4">
                <Input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="input-email"
                />
                <Input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  data-testid="input-password"
                />
                <Button 
                  type="submit" 
                  className="w-full gradient-primary"
                  disabled={loading}
                  data-testid="button-submit"
                >
                  {loading ? "Loading..." : (isLogin ? "Sign In" : "Create Account")}
                </Button>
              </form>
              
              <div className="mt-4 text-center">
                <button
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-primary hover:underline text-sm"
                  data-testid="link-toggle-auth"
                >
                  {isLogin ? "Need an account? Sign up" : "Already have an account? Sign in"}
                </button>
              </div>
              
              <div className="mt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowAuth(false)}
                  className="w-full"
                  data-testid="button-back"
                >
                  Back to Role Selection
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="w-full max-w-md text-center shadow-2xl">
          <CardContent className="p-8">
            {/* Hero image */}
            <img 
              src="https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?auto=format&fit=crop&w=400&h=200" 
              alt="Delicious food spread with pizza, burgers and fries" 
              className="w-full h-48 object-cover rounded-2xl mb-6"
            />
            
            <h1 className="text-3xl font-bold text-secondary mb-2">Welcome to FoodFlex</h1>
            <p className="text-gray-600 mb-8">Your favorite food, delivered fast</p>
            
            <div className="space-y-4">
              <Button
                onClick={() => handleRoleSelection("customer")}
                className="w-full gradient-primary text-white py-4 rounded-2xl font-semibold text-lg hover:shadow-lg transition-all"
                data-testid="button-customer-role"
              >
                <i className="fas fa-user mr-3"></i>
                Continue as Customer
              </Button>
              
              <Button
                onClick={() => handleRoleSelection("vendor")}
                variant="outline"
                className="w-full py-4 rounded-2xl font-semibold text-lg hover:bg-gray-100 transition-all"
                data-testid="button-vendor-role"
              >
                <i className="fas fa-store mr-3"></i>
                I'm a Restaurant
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
