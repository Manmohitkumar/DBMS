import { useEffect, useState } from "react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Plus } from "lucide-react";

interface Order {
  order_id: string;
  product_id: string;
  quantity_ordered: number;
  order_date: string;
  products?: { product_name: string; quantity_in_stock: number };
}

interface Product {
  product_id: string;
  product_name: string;
  quantity_in_stock: number;
}

const Orders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    product_id: "",
    quantity_ordered: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [ordersRes, productsRes] = await Promise.all([
        supabase
          .from("customer_orders")
          .select("*, products(product_name, quantity_in_stock)")
          .order("order_date", { ascending: false }),
        supabase.from("products").select("product_id, product_name, quantity_in_stock").order("product_name"),
      ]);

      if (ordersRes.error) throw ordersRes.error;
      if (productsRes.error) throw productsRes.error;

      setOrders(ordersRes.data || []);
      setProducts(productsRes.data || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Error",
        description: "Failed to load data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const selectedProduct = products.find((p) => p.product_id === formData.product_id);
      if (!selectedProduct) return;

      const quantity = parseInt(formData.quantity_ordered);
      if (quantity > selectedProduct.quantity_in_stock) {
        toast({
          title: "Error",
          description: "Insufficient stock available",
          variant: "destructive",
        });
        return;
      }

      const orderData = {
        product_id: formData.product_id,
        quantity_ordered: quantity,
      };

      const { error } = await supabase.from("customer_orders").insert([orderData]);

      if (error) throw error;
      toast({ title: "Success", description: "Order placed successfully" });

      setOpen(false);
      setFormData({ product_id: "", quantity_ordered: "" });
      fetchData();
    } catch (error) {
      console.error("Error placing order:", error);
      toast({
        title: "Error",
        description: "Failed to place order",
        variant: "destructive",
      });
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Customer Orders</h2>
            <p className="text-muted-foreground">Manage customer product orders</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => setFormData({ product_id: "", quantity_ordered: "" })}>
                <Plus className="mr-2 h-4 w-4" />
                Place Order
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Place New Order</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="product_id">Product</Label>
                  <Select
                    value={formData.product_id}
                    onValueChange={(value) => setFormData({ ...formData, product_id: value })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((product) => (
                        <SelectItem key={product.product_id} value={product.product_id}>
                          {product.product_name} (Stock: {product.quantity_in_stock})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="quantity_ordered">Quantity</Label>
                  <Input
                    id="quantity_ordered"
                    type="number"
                    min="1"
                    value={formData.quantity_ordered}
                    onChange={(e) => setFormData({ ...formData, quantity_ordered: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit" className="w-full">
                  Place Order
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Order History</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Quantity Ordered</TableHead>
                    <TableHead>Order Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.order_id}>
                      <TableCell className="font-medium">{order.products?.product_name}</TableCell>
                      <TableCell>{order.quantity_ordered}</TableCell>
                      <TableCell>{new Date(order.order_date).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Orders;
