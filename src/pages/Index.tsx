import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Users, ShoppingCart, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { toast } from "@/hooks/use-toast";

interface Stats {
  totalProducts: number;
  totalSuppliers: number;
  lowStockAlerts: number;
  recentOrders: number;
}

interface RecentTransaction {
  id: string;
  type: string;
  product_name: string;
  quantity: number;
  date: string;
}

const Index = () => {
  const [stats, setStats] = useState<Stats>({
    totalProducts: 0,
    totalSuppliers: 0,
    lowStockAlerts: 0,
    recentOrders: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState<RecentTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch total products
      const { count: productCount } = await supabase
        .from("products")
        .select("*", { count: "exact", head: true });

      // Fetch total suppliers
      const { count: supplierCount } = await supabase
        .from("suppliers")
        .select("*", { count: "exact", head: true });

      // Fetch low stock products
      const { data: lowStockProducts } = await supabase
        .from("products")
        .select("*");

      const lowStockCount = lowStockProducts?.filter(
        (p) => p.quantity_in_stock <= p.reorder_level
      ).length || 0;

      // Fetch recent orders count (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const { count: orderCount } = await supabase
        .from("customer_orders")
        .select("*", { count: "exact", head: true })
        .gte("order_date", sevenDaysAgo.toISOString());

      setStats({
        totalProducts: productCount || 0,
        totalSuppliers: supplierCount || 0,
        lowStockAlerts: lowStockCount,
        recentOrders: orderCount || 0,
      });

      // Fetch recent transactions
      const { data: purchases } = await supabase
        .from("purchases")
        .select("purchase_id, quantity_purchased, purchase_date, products(product_name)")
        .order("purchase_date", { ascending: false })
        .limit(3);

      const { data: orders } = await supabase
        .from("customer_orders")
        .select("order_id, quantity_ordered, order_date, products(product_name)")
        .order("order_date", { ascending: false })
        .limit(3);

      const transactions: RecentTransaction[] = [];
      
      purchases?.forEach((p: any) => {
        transactions.push({
          id: p.purchase_id,
          type: "Purchase",
          product_name: p.products?.product_name || "Unknown",
          quantity: p.quantity_purchased,
          date: new Date(p.purchase_date).toLocaleDateString(),
        });
      });

      orders?.forEach((o: any) => {
        transactions.push({
          id: o.order_id,
          type: "Order",
          product_name: o.products?.product_name || "Unknown",
          quantity: o.quantity_ordered,
          date: new Date(o.order_date).toLocaleDateString(),
        });
      });

      transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setRecentTransactions(transactions.slice(0, 5));

    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Dashboard</h2>
          <p className="text-muted-foreground">Overview of your inventory system</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Products</CardTitle>
              <Package className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {loading ? "..." : stats.totalProducts}
              </div>
              <p className="text-xs text-muted-foreground">Active in inventory</p>
            </CardContent>
          </Card>

          <Card className="border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Suppliers</CardTitle>
              <Users className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {loading ? "..." : stats.totalSuppliers}
              </div>
              <p className="text-xs text-muted-foreground">Registered suppliers</p>
            </CardContent>
          </Card>

          <Card className="border-warning/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
              <AlertTriangle className="h-5 w-5 text-warning" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-warning">
                {loading ? "..." : stats.lowStockAlerts}
              </div>
              <p className="text-xs text-muted-foreground">Need reordering</p>
            </CardContent>
          </Card>

          <Card className="border-success/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Recent Orders</CardTitle>
              <ShoppingCart className="h-5 w-5 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">
                {loading ? "..." : stats.recentOrders}
              </div>
              <p className="text-xs text-muted-foreground">Last 7 days</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {loading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : recentTransactions.length === 0 ? (
                <p className="text-muted-foreground">No recent transactions</p>
              ) : (
                recentTransactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between border-b pb-3 last:border-0"
                  >
                    <div>
                      <p className="font-medium text-foreground">{transaction.product_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {transaction.type} - {transaction.quantity} units
                      </p>
                    </div>
                    <div className="text-sm text-muted-foreground">{transaction.date}</div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Index;
