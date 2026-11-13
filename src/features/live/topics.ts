import { attendanceKeys } from '@/features/attendance/keys';
import { attentionKeys } from '@/features/attention/keys';
import { calendarKeys } from '@/features/calendar/keys';
import { claimKeys } from '@/features/claims/keys';
import { classKeys } from '@/features/classes/keys';
import { dashboardKeys } from '@/features/dashboard/keys';
import { equipmentKeys } from '@/features/equipment/keys';
import { expenseKeys } from '@/features/expenses/keys';
import { groupKeys } from '@/features/groups/keys';
import { invoiceKeys } from '@/features/invoices/keys';
import { memberKeys } from '@/features/members/keys';
import { paymentKeys } from '@/features/payments/keys';
import { reportKeys } from '@/features/reports/keys';
import { taskKeys } from '@/features/tasks/keys';
import type { EventTopic } from '@/shared';

type Key = readonly unknown[];

/** Which cached queries a live event makes stale. The dashboard follows every change. */
export const TOPIC_QUERIES: Record<EventTopic, Key[]> = {
  claims: [claimKeys.all, memberKeys.all, attentionKeys.all],
  refunds: [paymentKeys.all, attentionKeys.all],
  payments: [paymentKeys.all, invoiceKeys.all, reportKeys.all, attentionKeys.all],
  memberships: [memberKeys.all, reportKeys.all, calendarKeys.all],
  members: [memberKeys.all, groupKeys.all, calendarKeys.all],
  attendance: [attendanceKeys.all],
  tasks: [taskKeys.all, attentionKeys.all],
  invoices: [invoiceKeys.all, attentionKeys.all],
  expenses: [expenseKeys.all, reportKeys.all],
  equipment: [equipmentKeys.all, attentionKeys.all],
  classes: [classKeys.all],
};
export const ALWAYS: Key[] = [dashboardKeys.all];
