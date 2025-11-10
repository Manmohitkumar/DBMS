-- Create Supplier table
CREATE TABLE public.suppliers (
  supplier_id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  supplier_name TEXT NOT NULL,
  contact_no TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create Product table
CREATE TABLE public.products (
  product_id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_name TEXT NOT NULL,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(supplier_id) ON DELETE CASCADE,
  unit_price DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
  quantity_in_stock INTEGER NOT NULL DEFAULT 0 CHECK (quantity_in_stock >= 0),
  reorder_level INTEGER NOT NULL DEFAULT 10 CHECK (reorder_level >= 0),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create Purchase table
CREATE TABLE public.purchases (
  purchase_id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(product_id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(supplier_id) ON DELETE CASCADE,
  quantity_purchased INTEGER NOT NULL CHECK (quantity_purchased > 0),
  purchase_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create CustomerOrder table
CREATE TABLE public.customer_orders (
  order_id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(product_id) ON DELETE CASCADE,
  quantity_ordered INTEGER NOT NULL CHECK (quantity_ordered > 0),
  order_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create Reorder table
CREATE TABLE public.reorders (
  reorder_id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(product_id) ON DELETE CASCADE,
  current_stock INTEGER NOT NULL,
  reorder_quantity INTEGER NOT NULL,
  reorder_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security on all tables
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reorders ENABLE ROW LEVEL SECURITY;

-- Create public access policies (since this is an inventory management system without user-specific data)
CREATE POLICY "Allow public access to suppliers" ON public.suppliers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to products" ON public.products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to purchases" ON public.purchases FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to customer_orders" ON public.customer_orders FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to reorders" ON public.reorders FOR ALL USING (true) WITH CHECK (true);

-- Function to check and insert reorder when stock is low
CREATE OR REPLACE FUNCTION check_reorder_level()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if quantity_in_stock is less than or equal to reorder_level
  IF NEW.quantity_in_stock <= NEW.reorder_level THEN
    -- Insert into reorders table
    INSERT INTO public.reorders (product_id, current_stock, reorder_quantity, reorder_date)
    VALUES (NEW.product_id, NEW.quantity_in_stock, NEW.reorder_level * 2, now());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically check reorder level after product insert or update
CREATE TRIGGER trigger_check_reorder
AFTER INSERT OR UPDATE OF quantity_in_stock
ON public.products
FOR EACH ROW
EXECUTE FUNCTION check_reorder_level();

-- Function to update product stock after purchase
CREATE OR REPLACE FUNCTION update_stock_on_purchase()
RETURNS TRIGGER AS $$
BEGIN
  -- Increase quantity_in_stock when a purchase is made
  UPDATE public.products
  SET quantity_in_stock = quantity_in_stock + NEW.quantity_purchased
  WHERE product_id = NEW.product_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for purchase
CREATE TRIGGER trigger_update_stock_purchase
AFTER INSERT ON public.purchases
FOR EACH ROW
EXECUTE FUNCTION update_stock_on_purchase();

-- Function to update product stock after customer order
CREATE OR REPLACE FUNCTION update_stock_on_order()
RETURNS TRIGGER AS $$
BEGIN
  -- Decrease quantity_in_stock when an order is placed
  UPDATE public.products
  SET quantity_in_stock = quantity_in_stock - NEW.quantity_ordered
  WHERE product_id = NEW.product_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for customer order
CREATE TRIGGER trigger_update_stock_order
AFTER INSERT ON public.customer_orders
FOR EACH ROW
EXECUTE FUNCTION update_stock_on_order();

-- Insert sample suppliers
INSERT INTO public.suppliers (supplier_name, contact_no, email, address) VALUES
('Tech Solutions Ltd', '+1-555-0101', 'contact@techsolutions.com', '123 Tech Street, Silicon Valley, CA 94025'),
('Hardware Supplies Co', '+1-555-0202', 'sales@hardwaresupplies.com', '456 Hardware Ave, Austin, TX 78701'),
('Office Essentials Inc', '+1-555-0303', 'info@officeessentials.com', '789 Office Blvd, New York, NY 10001'),
('Electronics Warehouse', '+1-555-0404', 'orders@electronicswarehouse.com', '321 Electronics Way, Seattle, WA 98101');

-- Insert sample products (using supplier IDs from above)
INSERT INTO public.products (product_name, supplier_id, unit_price, quantity_in_stock, reorder_level)
SELECT 'Laptop Computer', supplier_id, 899.99, 25, 10 FROM public.suppliers WHERE supplier_name = 'Tech Solutions Ltd'
UNION ALL
SELECT 'Wireless Mouse', supplier_id, 29.99, 150, 50 FROM public.suppliers WHERE supplier_name = 'Hardware Supplies Co'
UNION ALL
SELECT 'Office Chair', supplier_id, 249.99, 8, 15 FROM public.suppliers WHERE supplier_name = 'Office Essentials Inc'
UNION ALL
SELECT 'USB Cable', supplier_id, 9.99, 200, 100 FROM public.suppliers WHERE supplier_name = 'Electronics Warehouse'
UNION ALL
SELECT 'Monitor 24 inch', supplier_id, 299.99, 12, 20 FROM public.suppliers WHERE supplier_name = 'Tech Solutions Ltd'
UNION ALL
SELECT 'Keyboard Mechanical', supplier_id, 79.99, 45, 25 FROM public.suppliers WHERE supplier_name = 'Hardware Supplies Co';

-- Insert sample purchases
INSERT INTO public.purchases (product_id, supplier_id, quantity_purchased, purchase_date)
SELECT p.product_id, p.supplier_id, 50, now() - interval '5 days'
FROM public.products p WHERE p.product_name = 'Laptop Computer'
UNION ALL
SELECT p.product_id, p.supplier_id, 100, now() - interval '3 days'
FROM public.products p WHERE p.product_name = 'Wireless Mouse';

-- Insert sample customer orders
INSERT INTO public.customer_orders (product_id, quantity_ordered, order_date)
SELECT product_id, 3, now() - interval '2 days'
FROM public.products WHERE product_name = 'Laptop Computer'
UNION ALL
SELECT product_id, 20, now() - interval '1 day'
FROM public.products WHERE product_name = 'Wireless Mouse';