-- SQL script to create and manipulate the products table

-- Create table
create table if not exists products (
   product_id        integer primary key,
   product_name      text not null,
   supplier_id       integer,
   unit_price        real,
   quantity_in_stock integer,
   reorder_level     integer
);

-- Insert sample data
insert into products (
   product_name,
   supplier_id,
   unit_price,
   quantity_in_stock,
   reorder_level
) values ( 'Sample Product',
           1,
           10.99,
           100,
           20 );

-- Select all products
select *
  from products;

-- Update a product
update products
   set
   unit_price = 12.99
 where product_id = 1;

-- Delete a product
delete from products
 where product_id = 1;