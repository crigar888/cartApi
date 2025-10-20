import {
  Controller,
  Get,
  Delete,
  Put,
  Body,
  Req,
  UseGuards,
  HttpStatus,
  HttpCode,
  BadRequestException,
} from '@nestjs/common';
import { BasicAuthGuard } from '../auth';
import { Order, OrderService } from '../order';
import { AppRequest, getUserIdFromRequest } from '../shared';
import { calculateCartTotal } from './models-rules';
import { CartService } from './services';
import { CartItem } from './models';
import { CreateOrderDto, PutCartPayload } from 'src/order/type';

@Controller('api/profile/cart')
export class CartController {
  constructor(
    private cartService: CartService,
    private orderService: OrderService,
  ) {}

  @UseGuards(BasicAuthGuard)
  @Get()
  async findUserCart(@Req() req: AppRequest): Promise<CartItem[]> {
    const userId = getUserIdFromRequest(req);
    const cart = await this.cartService.findCartWithItems(userId);

    // Mapeamos las entidades a los modelos esperados
    return (cart?.items ?? []).map((item) => ({
      product: {
        id: item.product_id,
        title: '',
        description: '',
        price: 0,
      },
      count: item.count,
    }));
  }

  @UseGuards(BasicAuthGuard)
  @Put()
  async updateUserCart(
    @Req() req: AppRequest,
    @Body() body: PutCartPayload,
  ): Promise<CartItem[]> {
    const userId = getUserIdFromRequest(req);
    const cart = await this.cartService.updateCart(userId, body);

    return (cart.items ?? []).map((item) => ({
      product: {
        id: item.product_id,
        title: '',
        description: '',
        price: 0,
      },
      count: item.count,
    }));
  }

  @UseGuards(BasicAuthGuard)
  @Delete()
  @HttpCode(HttpStatus.OK)
  async clearUserCart(@Req() req: AppRequest) {
    await this.cartService.clearCart(getUserIdFromRequest(req));
  }

  @UseGuards(BasicAuthGuard)
  @Put('order')
  async checkout(@Req() req: AppRequest, @Body() body: CreateOrderDto) {
    const userId = getUserIdFromRequest(req);
    const cart = await this.cartService.findCartWithItems(userId);

    if (!(cart && cart.items.length)) {
      throw new BadRequestException('Cart is empty');
    }

    const items = cart.items.map((item) => ({
      product: { id: item.product_id, title: '', description: '', price: 0 },
      count: item.count,
    }));

    const total = calculateCartTotal(items);
    const order = this.orderService.create({
      userId,
      cartId: cart.id,
      items: items.map(({ product, count }) => ({
        productId: product.id,
        count,
      })),
      address: body.address,
      total,
    });

    await this.cartService.clearCart(userId);
    return { order };
  }

  @UseGuards(BasicAuthGuard)
  @Get('order')
  getOrder(): Order[] {
    return this.orderService.getAll();
  }
}
