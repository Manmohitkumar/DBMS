import { useEffect, useState } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { AlertTriangle } from "lucide-react";

interface Reorder {
  reorder_id: string;
  product_id: string;
  current_stock: number;
  reorder_quantity: number;
  reorder_date: string;
  products?: { 
    product_name: string;
    reorder_level: number;
    suppliers?: { supplier_name: string };
  };
}

const Reorders = () => {
  const [reorders, setReorders] = useState<Reorder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReorders();
  }, []);

  const fetchReorders = async () => {
    try {
      const { data, error } = await supabase
        .from("reorders")
        .select("*, products(product_name, reorder_level, suppliers(supplier_name))")
        .order("reorder_date", { ascending: false });

      if (error) throw error;
      setReorders(data || []);
    } catch (error) {
      console.error("Error fetching reorders:", error);
      toast({
        title: "Error",
        description: "Failed to load reorder alerts",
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
          <h2 className="text-3xl font-bold text-foreground">Reorder Alerts</h2>
          <p className="text-muted-foreground">Automatic reorder triggers when stock falls below threshold</p>
        </div>

        <Card className="border-warning/20">
          <CardHeader className="bg-warning/5">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {loading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : reorders.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-muted-foreground">No reorder alerts at this time</p>
                <p className="text-sm text-muted-foreground mt-2">
                  All products are above their reorder levels
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product Name</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Current Stock</TableHead>
                    <TableHead>Reorder Level</TableHead>
                    <TableHead>Suggested Quantity</TableHead>
                    <TableHead>Alert Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reorders.map((reorder) => (
                    <TableRow key={reorder.reorder_id}>
                      <TableCell className="font-medium">{reorder.products?.product_name}</TableCell>
                      <TableCell>{reorder.products?.suppliers?.supplier_name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-warning/10 text-warning">
                          {reorder.current_stock}
                        </Badge>
                      </TableCell>
                      <TableCell>{reorder.products?.reorder_level}</TableCell>
                      <TableCell className="font-semibold text-success">
                        {reorder.reorder_quantity} units
                      </TableCell>
                      <TableCell>{new Date(reorder.reorder_date).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-warning/10 text-warning">
                          Action Required
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>About Reorder Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Reorder alerts are automatically generated when a product's stock level falls to or below its
              reorder level. The system suggests ordering twice the reorder level to ensure adequate stock.
              These alerts help maintain optimal inventory levels and prevent stockouts.
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Reorders;
