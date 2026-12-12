import { Tag } from 'antd';

const STATUS_COLOR = {
  ACTIVE: 'green',
  INACTIVE: 'red',
  EXPENSE: 'red',
  TRUE: 'blue',
  FALSE: 'orange',
  CREATE: 'green',
  INCOME: 'green',
  UPDATE: 'orange',
  DELETE: 'red',
  APPROVED: 'green',
  PENDING: 'orange',
  REJECTED: 'red',
  COMPLETED: 'green',
  SUCCESS: 'green',
  FAILED: 'red',
  LOGIN: 'blue',
  FORGOT_PASSWORD: 'purple',
  RESET_PASSWORD: 'cyan',
  ONGOING: 'orange',
  CANCELLED: 'red',
  HIGH: 'red',
  MEDIUM: 'orange',
  LOW: 'green',
} as const;

export type StatusType = keyof typeof STATUS_COLOR;

export const getStatusTag = (status: StatusType | boolean) => {
  const formattedStatus =
    typeof status === 'boolean' ? (status ? 'TRUE' : 'FALSE') : status;

  return <Tag color={STATUS_COLOR[formattedStatus]}>{formattedStatus}</Tag>;
};
