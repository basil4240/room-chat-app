import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MessagesModule } from '../messages/messages.module';
import { ChatGateway } from './chat.gateway';

@Module({
  imports: [JwtModule.register({}), MessagesModule],
  providers: [ChatGateway],
})
export class ChatModule {}
