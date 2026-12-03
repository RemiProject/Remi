import { Module } from '@nestjs/common';
import { HydrationService } from './hydration.service.js';
import { HydrationResolver } from './hydration.resolver.js';

@Module({ providers: [HydrationService, HydrationResolver] })
export class HydrationModule {}
