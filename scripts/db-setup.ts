/**
 * Creates collections, builds every declared index, and upserts system roles.
 * Safe to run repeatedly. Run once per environment: npm run db:setup
 */
import { connectToDatabase, disconnectFromDatabase } from "../src/lib/db/mongoose";
import { SYSTEM_ROLES } from "../src/modules/auth/permissions";
import {
  AddressModel,
  AuditLogModel,
  NotificationModel,
  RateLimitModel,
  NewsletterSubscriberModel,
  CampaignModel,
  BackInStockModel,
  CodChallengeModel,
  CounterModel,
  InvoiceModel,
  OrderModel,
  PaymentModel,
  WebhookEventModel,
  RefundModel,
  ReturnRequestModel,
  ShipmentModel,
  CartModel,
  CouponModel,
  CouponRedemptionModel,
  WishlistModel,
  InventoryBalanceModel,
  InventoryMovementModel,
  InventoryReservationModel,
  ProductionOrderModel,
  PurchaseOrderModel,
  SupplierModel,
  WarehouseModel,
  CatalogueCollectionModel,
  CategoryModel,
  ProductMediaModel,
  ProductReviewModel,
  ProductModel,
  ProductVariantModel,
  RoleModel,
  SessionModel,
  SupportTicketModel,
  UserModel,
  InfoPageModel,
  JournalPostModel,
  HeroSlideModel,
} from "../src/models";

async function main() {
  await connectToDatabase();

  const models = [
    UserModel,
    RoleModel,
    SessionModel,
    CategoryModel,
    ProductModel,
    ProductVariantModel,
    ProductMediaModel,
    CatalogueCollectionModel,
    ProductReviewModel,
    WarehouseModel,
    SupplierModel,
    InventoryBalanceModel,
    InventoryReservationModel,
    InventoryMovementModel,
    PurchaseOrderModel,
    ProductionOrderModel,
    AddressModel,
    AuditLogModel,
    NotificationModel,
    RateLimitModel,
    SupportTicketModel,
    NewsletterSubscriberModel,
    CampaignModel,
    BackInStockModel,
    CodChallengeModel,
    CounterModel,
    InvoiceModel,
    OrderModel,
    PaymentModel,
    WebhookEventModel,
    RefundModel,
    ReturnRequestModel,
    ShipmentModel,
    CartModel,
    WishlistModel,
    CouponModel,
    CouponRedemptionModel,
    InfoPageModel,
    JournalPostModel,
    HeroSlideModel,
  ];
  for (const model of models) {
    await model.createCollection().catch((e: { codeName?: string }) => {
      if (e.codeName !== "NamespaceExists") throw e;
    });
    await model.syncIndexes();
    console.log(`indexes ready: ${model.collection.name}`);
  }

  for (const role of SYSTEM_ROLES) {
    await RoleModel.updateOne(
      { key: role.key },
      { $set: { label: role.label, permissions: role.permissions, isSystem: true } },
      { upsert: true },
    );
    console.log(`role ready: ${role.key}`);
  }
}

main()
  .then(() => disconnectFromDatabase())
  .catch(async (error) => {
    console.error(error);
    await disconnectFromDatabase();
    process.exit(1);
  });
