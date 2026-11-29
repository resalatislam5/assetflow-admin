import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  ICreatePurchase,
  IPurchaseList,
  IPurchaseQuery,
  IUpdatePurchase,
  IViewPurchase,
} from '../types/purchaseTypes';

const purchaseEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getPurchaseList: build.query<Response<IPurchaseList[]>, IPurchaseQuery>({
      query: (query) => ({
        url: '/admin/purchases',
        params: query,
      }),
      providesTags: () => [CREATE_TAG('PURCHASE')],
    }),
    getSinglePurchase: build.query<Response<IViewPurchase>, string | number>({
      query: (id) => ({
        url: `/admin/purchases/${id}`,
      }),
      providesTags: () => [CREATE_TAG('PURCHASE')],
    }),
    createPurchase: build.mutation<Response<{ id: number }>, ICreatePurchase>({
      query: (body) => ({
        url: '/admin/purchases',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('PURCHASE'),
        CREATE_TAG('STOCK'),
        CREATE_TAG('ACCOUNT'),
        CREATE_TAG('SUPPLIER'),
        CREATE_TAG('PRODUCT'),
        CREATE_TAG('SUPPLIER_PAYMENT'),
        CREATE_TAG('SUPPLIER_LEDGER'),
      ],
    }),
    updatePurchase: build.mutation<
      Response<{ id: number }>,
      { body: IUpdatePurchase; id: string | number }
    >({
      query: ({ body, id }) => ({
        url: `/admin/purchases/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('PURCHASE'),
        CREATE_TAG('STOCK'),
        CREATE_TAG('ACCOUNT'),
        CREATE_TAG('SUPPLIER'),
        CREATE_TAG('PRODUCT'),
        CREATE_TAG('SUPPLIER_PAYMENT'),
        CREATE_TAG('SUPPLIER_LEDGER'),
      ],
    }),
    updatePurchaseStatus: build.mutation<
      Response<{ id: number; status: string }>,
      { id: string | number; status: string; warehouse_id?: number | string }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/purchases/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('PURCHASE'),
        CREATE_TAG('STOCK'),
        CREATE_TAG('ACCOUNT'),
        CREATE_TAG('SUPPLIER'),
        CREATE_TAG('SUPPLIER_PAYMENT'),
        CREATE_TAG('SUPPLIER_LEDGER'),
        CREATE_TAG('PRODUCT'),
      ],
    }),
    deletePurchase: build.mutation<Response<string>, string | number>({
      query: (id) => ({
        url: `/admin/purchases/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: () => [
        CREATE_TAG('PURCHASE'),
        CREATE_TAG('STOCK'),
        CREATE_TAG('ACCOUNT'),
        CREATE_TAG('SUPPLIER'),
        CREATE_TAG('PRODUCT'),
        CREATE_TAG('SUPPLIER_PAYMENT'),
        CREATE_TAG('SUPPLIER_LEDGER'),
      ],
    }),
  }),
});

export const {
  useGetPurchaseListQuery,
  useGetSinglePurchaseQuery,
  useCreatePurchaseMutation,
  useUpdatePurchaseMutation,
  useUpdatePurchaseStatusMutation,
  useDeletePurchaseMutation,
} = purchaseEndpoints;
