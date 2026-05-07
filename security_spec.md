# Security Specification - GihCake

## Data Invariants
1. A sale must contain at least one item.
2. Net total of a sale must be calculated correctly based on machine fees if applicable.
3. Inventory stock cannot be negative.
4. Users must be authenticated to perform any write operations.

## The Dirty Dozen Payloads

1. **Identity Spoofing (Create Product)**: Unauthenticated user attempts to create a product.
   - Expected: `PERMISSION_DENIED`
2. **Resource Poisoning (Long ID)**: Creating a product with a 2KB string as ID.
   - Expected: `PERMISSION_DENIED`
3. **Price Manipulation**: Updating a product to have a negative price.
   - Expected: `PERMISSION_DENIED`
4. **Stock Poisoning**: Setting stock to -100.
   - Expected: `PERMISSION_DENIED`
5. **Fee Manipulation**: Setting a machine fee to 0% when it should be higher.
   - Expected: `PERMISSION_DENIED`
6. **Orphaned Sale**: Creating a sale without any items.
   - Expected: `PERMISSION_DENIED`
7. **Net Total Fraud**: Creating a sale where `netTotal` is higher than `total`.
   - Expected: `PERMISSION_DENIED`
8. **Unauthorized Machine Config**: User trying to delete a machine config they didn't create (or general auth check).
   - Expected: `PERMISSION_DENIED`
9. **Timestamp Spoofing**: Setting a backdated `date` on a sale.
   - Expected: `PERMISSION_DENIED`
10. **Shadow Field Injection**: Adding `isAdmin: true` to a Sale document.
    - Expected: `PERMISSION_DENIED`
11. **Massive Sale Array**: Creating a sale with 1,000,000 items (Resource Exhaustion).
    - Expected: `PERMISSION_DENIED`
12. **PII Leak Test**: Attempting to read `/users` (if it existed) or sensitive system metadata.
    - Expected: `PERMISSION_DENIED`
