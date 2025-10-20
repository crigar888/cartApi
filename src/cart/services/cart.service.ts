import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PutCartPayload } from 'src/order/type';
import { CartItemEntity } from '../cart-item.entity';
import { CartEntity, CartStatuses } from '../cart.entity';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartEntity)
    private readonly cartRepository: Repository<CartEntity>,

    @InjectRepository(CartItemEntity)
    private readonly cartItemRepository: Repository<CartItemEntity>,
  ) {}

  async findCartWithItems(userId: string): Promise<CartEntity | null> {
    return this.cartRepository.findOne({
      where: { user_id: userId },
      relations: ['items'],
    });
  }

  async updateCart(userId: string, payload: PutCartPayload): Promise<CartEntity> {
    let cart = await this.findCartWithItems(userId);
    if (!cart) {
      cart = this.cartRepository.create({
        user_id: userId,
        status: CartStatuses.OPEN,
        items: [],
      });
      await this.cartRepository.save(cart);
    }

    let item = cart.items.find((i) => i.product_id === payload.product.id);
    if (!item) {
      item = this.cartItemRepository.create({
        product_id: payload.product.id,
        count: payload.count,
        cart,
      });
      await this.cartItemRepository.save(item);
    } else if (payload.count === 0) {
      await this.cartItemRepository.remove(item);
    } else {
      item.count = payload.count;
      await this.cartItemRepository.save(item);
    }

    return this.findCartWithItems(userId);
  }

  async clearCart(userId: string): Promise<void> {
    const cart = await this.findCartWithItems(userId);
    if (cart) {
      await this.cartItemRepository.delete({ cart: { id: cart.id } });
    }
  }
}
