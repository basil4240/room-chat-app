import { UsePipes, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { MessagesService } from '../messages/messages.service';

type AuthSocket = Socket & {
  user?: {
    id: string;
    email: string;
  };
};

@WebSocketGateway({
  cors: {
    origin: [/^http:\/\/localhost:\d+$/],
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly messages: MessagesService,
  ) {}

  async handleConnection(client: AuthSocket) {
    const token = client.handshake.auth?.token;

    if (!token || typeof token !== 'string') {
      client.disconnect();
      return;
    }

    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; email: string }>(token, {
        secret: this.config.getOrThrow<string>('JWT_SECRET'),
      });
      client.user = { id: payload.sub, email: payload.email };
    } catch {
      client.disconnect();
    }
  }

  @SubscribeMessage('room:join')
  async joinRoom(@MessageBody() body: { roomId: string }, @ConnectedSocket() client: AuthSocket) {
    await client.join(body.roomId);
    return { ok: true };
  }

  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage('message:send')
  async sendMessage(
    @MessageBody() body: { roomId: string; content: string },
    @ConnectedSocket() client: AuthSocket,
  ) {
    if (!client.user) {
      client.disconnect();
      return;
    }

    const message = await this.messages.create(body.roomId, client.user.id, body.content);
    this.server.to(body.roomId).emit('message:new', message);
    return message;
  }
}
