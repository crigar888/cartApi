import { Module } from '@nestjs/common';

import { OrderModule } from '../order/order.module';

import { TypeOrmModule } from '@nestjs/typeorm';
import { CartItemEntity } from './cart-item.entity';
import { CartController } from './cart.controller';
import { CartEntity } from './cart.entity';
import { CartService } from './services';

@Module({
  imports: [OrderModule, TypeOrmModule.forFeature([CartEntity, CartItemEntity])],
  providers: [CartService],
  controllers: [CartController],
})
export class CartModule {}
