import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";

interface CustomerRewards {
  id: string;
  customerId: string;
  weeklyOrderCount: number;
  weeklyGoal: number;
  giftCardBalance: string;
  weekStartDate: string;
}

export function RewardsWidget() {
  const { data: rewards } = useQuery<CustomerRewards>({
    queryKey: ["/api/rewards"],
  });

  if (!rewards) {
    return null;
  }

  const progress = Math.min(rewards.weeklyOrderCount / rewards.weeklyGoal, 1);
  const progressPercentage = progress * 100;
  const isGoalReached = rewards.weeklyOrderCount >= rewards.weeklyGoal;

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="gradient-accent rounded-2xl px-4 py-2 text-white shadow-lg"
      data-testid="rewards-widget"
    >
      <div className="flex items-center space-x-2">
        <i className={`fas ${isGoalReached ? 'fa-trophy' : 'fa-gift'}`}></i>
        <div>
          <div className="text-xs font-medium" data-testid="text-weekly-progress">
            Weekly Goal: {rewards.weeklyOrderCount}/{rewards.weeklyGoal} orders
          </div>
          <div className="w-16 bg-white/30 rounded-full h-1 mt-1">
            <motion.div
              className="bg-white rounded-full h-1"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercentage}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
        </div>
        <span className="font-bold" data-testid="text-gift-card-balance">
          ${parseFloat(rewards.giftCardBalance).toFixed(0)}
        </span>
      </div>
      
      {isGoalReached && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="text-xs mt-1 bg-white/20 rounded-full px-2 py-1 text-center"
        >
          🎉 Goal reached! Bonus added!
        </motion.div>
      )}
    </motion.div>
  );
}
