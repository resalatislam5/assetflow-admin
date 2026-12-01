export interface ICreateUnit {
  name: string;
  code: string;
  allow_decimal?: boolean;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface IUnitList {
  id: number | string;
  name: string;
  code: string;
  allow_decimal: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  products_count?: number;
  created_at?: string;
  updated_at?: string;
}

export type IViewUnit = IUnitList;

export interface IUnitMutationData {
  id: number;
}

export type IUnitQuery = Partial<{
  limit: number;
  skip: number;
  page: number;
  search: string;
  status: 'ACTIVE' | 'INACTIVE';
  is_active: boolean;
}>;
