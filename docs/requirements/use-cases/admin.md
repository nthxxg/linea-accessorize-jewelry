# Admin use cases

## UC-15 Manage suppliers

Actor: Admin  
Goal: Keep supplier data for purchasing.

Main flow:

1. View the supplier list.
2. Add a supplier with name, tax code, address, phone, email and contact person.
3. Edit it, or mark it as inactive.

Other flows: Supplier has stock transactions: it cannot be deleted. Duplicate tax code: should be rejected, not built.

## UC-16 Manage staff

Actor: Admin  
Goal: Give employees the right access.

Main flow:

1. Open the staff list.
2. Create an account with name, username, email, password and role.
3. Edit, lock or unlock an account. A locked account cannot sign in.

Other flows: Email or username already used: an error is shown. Email to the new staff member: not built.

## UC-17 View reports

Actor: Admin  
Goal: Understand how the shop is doing.

Main flow:

1. Open reports.
2. Choose a period for the revenue report.
3. See revenue, orders by status, best sellers, products and customers.
4. Export to Excel.

Other flows: No data: an empty state is shown. Export to PDF: not built.

## UC-18 Manage vouchers

Actor: Admin  
Goal: Run promotions.

Main flow:

1. View the voucher list.
2. Create a voucher with code, type (percentage, fixed amount or free shipping), value, dates, limits and minimum order.
3. Edit it or switch it off.

Other flows: Code already used: an error is shown. End date not after start date: an error is shown. Total limit reached: the voucher is refused at checkout.
