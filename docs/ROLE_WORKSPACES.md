# Kitchen and Driver Workspaces

## Kitchen staff
- Sign in with a staff account whose role is `CHEF`.
- Successful login routes to `/kitchen`.
- The kitchen workspace has its own minimal header and logout action.
- It displays active restaurant orders in New, Preparing, and Ready queues.
- Kitchen staff can move orders from New to Preparing and Preparing to Ready.
- Kitchen staff cannot manually complete delivery orders or use owner billing controls.

## Delivery staff
- Sign in with a staff account whose role is `DELIVERY`.
- Successful login routes to `/driver`.
- The driver workspace displays only delivery orders assigned to the signed-in driver.
- Drivers can mark an assigned order as Out for Delivery, Delivered, or Failed.
- The delivery API validates the signed-in driver against the order assignment.
- Driver accounts do not receive the manager driver directory in the delivery API response.

## Manager and owner access
- Owners and managers retain the operations dashboard and can also open `/kitchen` and `/driver` for supervision.
- The original `/dashboard/kitchen` and `/dashboard/delivery` pages remain available for manager/owner operations.

## Verification notes
The source inventory script (`npm run audit:static`) passes its 49 source-presence checks. This is not a TypeScript build, browser test, database test, or production certification. Run `npm install`, `npm run build`, and the documented tests on the deployment machine before release.
