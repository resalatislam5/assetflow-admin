export type AccountHeadCategory =
  | 'ASSET'
  | 'LIABILITY'
  | 'EQUITY'
  | 'REVENUE'
  | 'EXPENSE';

export type AccountHeadStatus = 'ACTIVE' | 'INACTIVE';

export interface IAccountHeadList {
  id: number;
  parent_id?: number | null;
  parent_name?: string | null;
  code?: string | null;
  name: string;
  account_category: AccountHeadCategory;
  status: AccountHeadStatus;
  created_at: string;
}

export interface IAccountHeadSingle extends IAccountHeadList {
  created_by?: number | null;
  created_by_name?: string | null;
  updated_at: string;
}

export type IAccountHeadQuery = Partial<{
  limit: number;
  page: number;
  skip: number;
  search: string;
  status: AccountHeadStatus;
  account_category: AccountHeadCategory;
  parent_id: number | string;
}>;

export interface ICreateAccountHead {
  parent_id?: number | null;
  code?: string;
  name: string;
  account_category: AccountHeadCategory;
  status?: AccountHeadStatus;
}

export interface IUpdateAccountHead {
  parent_id?: number | null;
  code?: string | null;
  name: string;
  account_category: AccountHeadCategory;
  status?: AccountHeadStatus;
}

export const ACCOUNT_HEAD_CATEGORY_OPTIONS: Array<{
  label: string;
  value: AccountHeadCategory;
}> = [
  { label: 'ASSET', value: 'ASSET' },
  { label: 'LIABILITY', value: 'LIABILITY' },
  { label: 'EQUITY', value: 'EQUITY' },
  { label: 'REVENUE', value: 'REVENUE' },
  { label: 'EXPENSE', value: 'EXPENSE' },
];

export const ACCOUNT_HEAD_STATUS_OPTIONS: Array<{
  label: string;
  value: AccountHeadStatus;
}> = [
  { label: 'ACTIVE', value: 'ACTIVE' },
  { label: 'INACTIVE', value: 'INACTIVE' },
];
