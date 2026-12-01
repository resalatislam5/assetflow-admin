import type { UploadFile } from 'antd/es/upload';

export interface ICategoryAttributeItem {
  id: number;
  name: string;
  type: 'SELECT' | 'RADIO' | 'TEXT' | 'COLOR';
}

export interface ICreateCategory {
  name: string;
  parent_id?: number | string;
  description?: string;
  image?: string | UploadFile[];
  remove_image?: boolean;
  display_order?: number;
  status?: 'ACTIVE' | 'INACTIVE';
  attribute_ids?: number[];
}

export interface ICategoryList {
  id: number | string;
  name: string;
  parent_id?: number | string;
  parent_name?: string;
  image?: string;
  display_order?: number;
  status: 'ACTIVE' | 'INACTIVE';
  children_count?: number;
  products_count?: number;
  created_at?: string;
}

export interface ICategoryTreeItem {
  id: number | string;
  parent_id?: number | string | null;
  name: string;
  image?: string;
  display_order?: number;
  is_active?: boolean;
  status?: 'ACTIVE' | 'INACTIVE';
  children?: ICategoryTreeItem[];
}

export interface IViewCategory extends ICategoryList {
  parent_name?: string;
  description?: string;
  updated_at?: string;
  attribute_ids?: number[];
  effective_attribute_ids?: number[];
  inherited_from_parent?: boolean;
  attributes?: ICategoryAttributeItem[];
  inherited_attributes?: ICategoryAttributeItem[];
}

export type ICategoryQuery = Partial<{
  limit: number;
  page: number;
  search: string;
  status: 'ACTIVE' | 'INACTIVE';
  parent_id: string | number;
  is_root: boolean | string;
}>;
