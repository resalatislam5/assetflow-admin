import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  ICreateMoneyReceipt,
  IMoneyReceiptList,
  IMoneyReceiptQuery,
  IMoneyReceiptSummary,
  IUpdateMoneyReceiptStatus,
  IViewMoneyReceipt,
} from '../types/moneyReceiptTypes';

const INVALIDATION_TAGS = [
  CREATE_TAG('MONEY_RECEIPT'),
  CREATE_TAG('ORDER'),
  CREATE_TAG('INVOICE'),
  CREATE_TAG('ACCOUNT'),
  CREATE_TAG('CASH_DRAWER'),
  CREATE_TAG('CUSTOMER'),
  CREATE_TAG('CUSTOMER_LEDGER'),
  CREATE_TAG('GENERAL_JOURNAL'),
  CREATE_TAG('GENERAL_LEDGER'),
  CREATE_TAG('TRIAL_BALANCE'),
  CREATE_TAG('BALANCE_SHEET'),
  CREATE_TAG('INCOME_STATEMENT'),
];

const moneyReceiptEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getMoneyReceiptList: build.query<
      Response<IMoneyReceiptList[]>,
      IMoneyReceiptQuery
    >({
      query: (query) => ({
        url: '/admin/money-receipts',
        params: query,
      }),
      providesTags: () => [CREATE_TAG('MONEY_RECEIPT'), CREATE_TAG('ORDER')],
    }),
    getMoneyReceiptSummary: build.query<
      Response<IMoneyReceiptSummary>,
      IMoneyReceiptQuery | void
    >({
      query: (query) => ({
        url: '/admin/money-receipts/summary',
        params: query || undefined,
      }),
      providesTags: () => [CREATE_TAG('MONEY_RECEIPT'), CREATE_TAG('ORDER')],
    }),
    getSingleMoneyReceipt: build.query<
      Response<IViewMoneyReceipt>,
      string | number
    >({
      query: (id) => ({
        url: `/admin/money-receipts/${id}`,
      }),
      providesTags: () => [CREATE_TAG('MONEY_RECEIPT'), CREATE_TAG('ORDER')],
    }),
    createMoneyReceipt: build.mutation<
      Response<{ id: number; receipt_number: string; status: string }>,
      FormData | ICreateMoneyReceipt
    >({
      query: (body) => ({
        url: '/admin/money-receipts',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => INVALIDATION_TAGS,
    }),
    updateMoneyReceiptStatus: build.mutation<
      Response<{ id: number; receipt_number: string; status: string }>,
      { id: number | string; body: IUpdateMoneyReceiptStatus }
    >({
      query: ({ id, body }) => ({
        url: `/admin/money-receipts/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: () => INVALIDATION_TAGS,
    }),
    deleteMoneyReceipt: build.mutation<Response<string>, string | number>({
      query: (id) => ({
        url: `/admin/money-receipts/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: () => INVALIDATION_TAGS,
    }),
  }),
});

export const {
  useGetMoneyReceiptListQuery,
  useGetMoneyReceiptSummaryQuery,
  useGetSingleMoneyReceiptQuery,
  useCreateMoneyReceiptMutation,
  useUpdateMoneyReceiptStatusMutation,
  useDeleteMoneyReceiptMutation,
} = moneyReceiptEndpoints;
