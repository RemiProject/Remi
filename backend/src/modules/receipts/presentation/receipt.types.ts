import { Field, Float, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsDate, IsEnum, IsOptional, IsString, IsUUID, Matches, MaxLength, ValidateNested } from 'class-validator';
import { Unit } from '@/shared/food-unit.js';
import { DecimalScalar, LocalDateScalar } from '@/platform/graphql/scalars.js';
import { StorageLocation } from '@/modules/inventory/storage-location.js';

export enum ReceiptMatchConfidence { HIGH = 'HIGH', MEDIUM = 'MEDIUM', NONE = 'NONE' }
registerEnumType(ReceiptMatchConfidence, { name: 'ReceiptMatchConfidence' });

/** Average days a fresh food keeps in each place (USDA FoodKeeper); null where FoodKeeper gives no figure. */
@ObjectType()
export class ReceiptKeepsType {
  @Field(() => Int, { nullable: true }) counter!: number | null;
  @Field(() => Int, { nullable: true }) fridge!: number | null;
  @Field(() => Int, { nullable: true }) freezer!: number | null;
  @Field() ripensAtRoomTemp!: boolean;
}

@ObjectType()
export class ReceiptFoodOptionType {
  @Field(() => ID) foodId!: string;
  @Field() name!: string;
  @Field(() => String, { nullable: true }) arabicName!: string | null;
  @Field() categoryCode!: string;
  @Field() categoryName!: string;
  @Field(() => Unit) defaultUnit!: Unit;
  @Field(() => DecimalScalar, { nullable: true }) gramsPerPiece!: string | null;
  @Field(() => StorageLocation) storageLocation!: StorageLocation;
  @Field(() => ReceiptKeepsType, { nullable: true }) keeps!: ReceiptKeepsType | null;
  @Field(() => Float) score!: number;
}

@ObjectType()
export class ReceiptStockType {
  @Field(() => DecimalScalar) quantity!: string;
  @Field(() => Unit) unit!: Unit;
}

@ObjectType()
export class ReceiptLineMatchType {
  @Field() query!: string;
  @Field(() => ReceiptMatchConfidence) confidence!: ReceiptMatchConfidence;
  @Field(() => ReceiptFoodOptionType, { nullable: true }) food!: ReceiptFoodOptionType | null;
  @Field(() => [ReceiptFoodOptionType]) alternatives!: ReceiptFoodOptionType[];
  /** What the kitchen already holds of the matched food, per unit. */
  @Field(() => [ReceiptStockType]) inKitchen!: ReceiptStockType[];
}

@InputType()
export class ReceiptItemInput {
  @Field(() => ID) @IsUUID() foodId!: string;
  @Field(() => DecimalScalar) @IsString() @Matches(/^\d+(?:\.\d{1,3})?$/) amount!: string;
  @Field(() => Unit) @IsEnum(Unit) unit!: Unit;
  @Field(() => StorageLocation) @IsEnum(StorageLocation) storageLocation!: StorageLocation;
  @Field(() => Date, { nullable: true }) @IsOptional() @IsDate() estimatedExpiryAt?: Date;
}

@InputType()
export class ReceiveReceiptInput {
  @Field() @IsString() @MaxLength(160) idempotencyKey!: string;
  @Field(() => LocalDateScalar, { nullable: true }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) purchaseDate?: string;
  @Field(() => [ReceiptItemInput]) @ArrayMinSize(1) @ArrayMaxSize(80) @ValidateNested({ each: true }) @Type(() => ReceiptItemInput) items!: ReceiptItemInput[];
}

@ObjectType()
export class ReceivedReceiptItemType {
  @Field(() => ID) foodId!: string;
  @Field(() => ID) inventoryItemId!: string;
  @Field(() => DecimalScalar) quantity!: string;
  @Field(() => Unit) unit!: Unit;
}

@ObjectType()
export class ReceiveReceiptResultType {
  @Field(() => Int) added!: number;
  /** True when this receipt was already added with the same key; nothing was added twice. */
  @Field() replayed!: boolean;
  @Field(() => [ReceivedReceiptItemType]) items!: ReceivedReceiptItemType[];
}

export enum BarcodeSource { REMI = 'REMI', OPEN_FOOD_FACTS = 'OPEN_FOOD_FACTS' }
registerEnumType(BarcodeSource, { name: 'BarcodeSource' });

/** What a packaged product's own label says, per 100 g or 100 ml. Fields the label leaves out are null, never 0. */
@ObjectType()
export class BarcodeLabelType {
  /** "100g" or "100ml". */
  @Field() per!: string;
  @Field(() => Float, { nullable: true }) calories?: number;
  @Field(() => Float, { nullable: true }) proteinG?: number;
  @Field(() => Float, { nullable: true }) carbsG?: number;
  @Field(() => Float, { nullable: true }) fatG?: number;
  @Field(() => Float, { nullable: true }) fiberG?: number;
  @Field(() => Float, { nullable: true }) sugarG?: number;
  @Field(() => Float, { nullable: true }) sodiumMg?: number;
  @Field(() => Float, { nullable: true }) servingG?: number;
  /** Credit line to show with the values, e.g. "Open Food Facts (ODbL)". */
  @Field(() => String, { nullable: true }) source?: string;
  @Field(() => String, { nullable: true }) sourceUrl?: string;
}

@ObjectType()
export class BarcodeProductType {
  @Field() barcode!: string;
  @Field(() => BarcodeSource) source!: BarcodeSource | 'REMI' | 'OPEN_FOOD_FACTS';
  @Field() name!: string;
  @Field(() => String, { nullable: true }) nameAr!: string | null;
  @Field(() => String, { nullable: true }) brand!: string | null;
  @Field(() => DecimalScalar, { nullable: true }) packageSize!: string | null;
  @Field(() => Unit, { nullable: true }) packageUnit!: Unit | string | null;
  @Field(() => BarcodeLabelType, { nullable: true }) label!: BarcodeLabelType | null;
  /** The catalogue food this product is, like a matched receipt line (stock, storage and alternatives included). */
  @Field(() => ReceiptLineMatchType) match!: ReceiptLineMatchType;
}

