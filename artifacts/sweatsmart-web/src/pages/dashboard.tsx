import { useProfile } from "@/hooks/use-profile";
import { useWater } from "@/hooks/use-water";
import { useStreak } from "@/hooks/use-streak";
import { useBadges } from "@/hooks/use-badges";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const [profile] = useProfile();
  const [water] = useWater();
  const [streak] = useStreak();
  const [badges] = useBadges();

  const today = new Date().toISOString().split('T')[0];
  const todayWater = water[today] || 0;
  const waterGoal = 8;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold">{getGreeting()}{profile?.name ? `, ${profile.name}` : ''}!</h1>
        <p className="text-muted-foreground mt-1">Let's make today count.</p>
      </header>

      {!profile && (
        <Card className="bg-primary/10 border-primary/20">
          <CardContent className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-primary">Welcome to SweatSmart!</h3>
              <p className="text-sm text-muted-foreground">Set up your profile to get personalized recommendations.</p>
            </div>
            <Link href="/profile">
              <Button>Setup Profile</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Water Intake</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-500 mb-2">{todayWater} / {waterGoal} <span className="text-sm font-normal text-muted-foreground">glasses</span></div>
            <Progress value={(todayWater / waterGoal) * 100} className="h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Current Streak</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-500 mb-2">{streak.count} <span className="text-sm font-normal text-muted-foreground">days</span></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Badges Earned</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-500 mb-2">{Object.values(badges).filter(Boolean).length} <span className="text-sm font-normal text-muted-foreground">total</span></div>
          </CardContent>
        </Card>
      </div>

      <h2 className="text-xl font-bold mt-8 mb-4">Quick Actions</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link href="/calculators">
          <Card className="hover:bg-muted/50 cursor-pointer transition-colors border-blue-200 dark:border-blue-900">
            <CardContent className="pt-6 text-center text-blue-600 dark:text-blue-400 font-medium">
              Calculators
            </CardContent>
          </Card>
        </Link>
        <Link href="/nutrition">
          <Card className="hover:bg-muted/50 cursor-pointer transition-colors border-orange-200 dark:border-orange-900">
            <CardContent className="pt-6 text-center text-orange-600 dark:text-orange-400 font-medium">
              Nutrition
            </CardContent>
          </Card>
        </Link>
        <Link href="/fitness">
          <Card className="hover:bg-muted/50 cursor-pointer transition-colors border-red-200 dark:border-red-900">
            <CardContent className="pt-6 text-center text-red-600 dark:text-red-400 font-medium">
              Fitness
            </CardContent>
          </Card>
        </Link>
        <Link href="/wellness">
          <Card className="hover:bg-muted/50 cursor-pointer transition-colors border-purple-200 dark:border-purple-900">
            <CardContent className="pt-6 text-center text-purple-600 dark:text-purple-400 font-medium">
              Wellness
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
