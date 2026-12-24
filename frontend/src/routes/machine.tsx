import { createFileRoute } from '@tanstack/react-router';
import { MachinePage } from '@/features/machine/machine-page';

export const Route = createFileRoute('/machine')({ component: MachinePage });
