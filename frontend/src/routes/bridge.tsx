import { createFileRoute } from '@tanstack/react-router';
import { BridgePage } from '@/features/bridge/bridge-page';

export const Route = createFileRoute('/bridge')({ component: BridgePage });
