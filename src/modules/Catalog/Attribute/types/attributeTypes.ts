export type TAttributeType = 'SELECT' | 'RADIO' | 'TEXT' | 'COLOR';

export interface IAttributeValue {
  id?: number | string;
  value: string;
  color_code?: string | null;
  display_order?: number;
}

export interface ICreateAttribute {
  name: string;
  type: TAttributeType;
  values?: IAttributeValue[];
}

export interface IAttributeList {
  id: number | string;
  name: string;
  slug: string;
  type: TAttributeType;
  values_count?: number;
  values?: IAttributeValue[];
  created_at?: string;
}

export type IViewAttribute = IAttributeList;

export type IAttributeQuery = Partial<{
  limit: number;
  page: number;
  search: string;
  type: TAttributeType;
}>;
