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

interface Purchase {
  purchase_id: string;
  product_id: string;
  supplier_id: string;
  quantity_purchased: number;
  purchase_date: string;
  products?: { product_name: string };
  suppliers?: { supplier_name: string };
}

interface Product {
  product_id: string;
  product_name: string;
  supplier_id: string;
}

const Purchases = () => {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    product_id: "",
    quantity_purchased: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [purchasesRes, productsRes] = await Promise.all([
        supabase
          .from("purchases")
          .select("*, products(product_name), suppliers(supplier_name)")
          .order("purchase_date", { ascending: false }),
        supabase.from("products").select("product_id, product_name, supplier_id").order("product_name"),
      ]);

      if (purchasesRes.error) throw purchasesRes.error;
      if (productsRes.error) throw productsRes.error;

      setPurchases(purchasesRes.data || []);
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

      const purchaseData = {
        product_id: formData.product_id,
        supplier_id: selectedProduct.supplier_id,
        quantity_purchased: parseInt(formData.quantity_purchased),
      };

      const { error } = await supabase.from("purchases").insert([purchaseData]);

      if (error) throw error;
      toast({ title: "Success", description: "Purchase recorded successfully" });

      setOpen(false);
      setFormData({ product_id: "", quantity_purchased: "" });
      fetchData();
    } catch (error) {
      console.error("Error saving purchase:", error);
      toast({
        title: "Error",
        description: "Failed to record purchase",
        variant: "destructive",
      });
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Purchases</h2>
            <p className="text-muted-foreground">Record product purchases from suppliers</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => setFormData({ product_id: "", quantity_purchased: "" })}>
                <Plus className="mr-2 h-4 w-4" />
                Record Purchase
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Record New Purchase</DialogTitle>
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
                          {product.product_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="quantity_purchased">Quantity Purchased</Label>
                  <Input
                    id="quantity_purchased"
                    type="number"
                    min="1"
                    value={formData.quantity_purchased}
                    onChange={(e) => setFormData({ ...formData, quantity_purchased: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit" className="w-full">
                  Record Purchase
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Purchase History</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Purchase Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {purchases.map((purchase) => (
                    <TableRow key={purchase.purchase_id}>
                      <TableCell className="font-medium">{purchase.products?.product_name}</TableCell>
                      <TableCell>{purchase.suppliers?.supplier_name}</TableCell>
                      <TableCell>{purchase.quantity_purchased}</TableCell>
                      <TableCell>{new Date(purchase.purchase_date).toLocaleDateString()}</TableCell>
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

export default Purchases;
