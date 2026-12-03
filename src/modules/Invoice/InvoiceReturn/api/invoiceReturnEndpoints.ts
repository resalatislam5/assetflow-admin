import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  ICreateInvoiceReturn,
  IInvoiceReturn,
  IInvoiceReturnQuery,
  IInvoiceReturnSummary,
  IReturnableInvoice,
  IUpdateReturnStatus,
} from '../types/invoiceReturnTypes';

const invoiceReturnEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getOrderReturnList: build.query<
      Response<IInvoiceReturn[]>,
      IInvoiceReturnQuery
    >({
      query: (query) => ({
        url: 'admin/invoice-returns',
        params: query,
      }),
      providesTags: () => [
        CREATE_TAG('INVOICE_RETURN'),
        CREATE_TAG('ORDER_RETURN'),
      ],
    }),

    getSingleOrderReturn: build.query<
      Response<IInvoiceReturn>,
      string | number
    >({
      query: (id) => ({
        url: `admin/invoice-returns/${id}`,
      }),
      providesTags: () => [
        CREATE_TAG('INVOICE_RETURN'),
        CREATE_TAG('ORDER_RETURN'),
      ],
    }),

    getOrderReturnSummary: build.query<Response<IInvoiceReturnSummary>, void>({
      query: () => ({
        url: 'admin/invoice-returns/summary',
      }),
      providesTags: () => [
        CREATE_TAG('INVOICE_RETURN'),
        CREATE_TAG('ORDER_RETURN'),
      ],
    }),

    getReturnableInvoice: build.query<
      Response<IReturnableInvoice>,
      string | number
    >({
      query: (invoiceId) => ({
        url: `admin/invoice-returns/returnable/${invoiceId}`,
      }),
      providesTags: () => [
        CREATE_TAG('INVOICE_RETURN'),
        CREATE_TAG('INVOICE'),
      ],
    }),

    createOrderReturn: build.mutation<
      Response<{ id: number; return_number: string }>,
      ICreateInvoiceReturn
    >({
      query: (body) => ({
        url: 'admin/invoice-returns',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('INVOICE_RETURN'),
        CREATE_TAG('ORDER_RETURN'),
        CREATE_TAG('INVOICE'),
        CREATE_TAG('ORDER'),
      ],
    }),

    updateReturnStatus: build.mutation<
      Response<string>,
      { id: string | number; body: IUpdateReturnStatus }
    >({
      query: ({ id, body }) => ({
        url: `admin/invoice-returns/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('INVOICE_RETURN'),
        CREATE_TAG('ORDER_RETURN'),
        CREATE_TAG('INVOICE'),
        CREATE_TAG('ORDER'),
        CREATE_TAG('STOCK'),
        CREATE_TAG('INVENTORY'),
        CREATE_TAG('STOCK_REPORT'),
        CREATE_TAG('STOCK_BATCH_REPORT'),
        CREATE_TAG('DAMAGED_PRODUCT_REPORT'),
        CREATE_TAG('CUSTOMER'),
        CREATE_TAG('CUSTOMER_LEDGER'),
        CREATE_TAG('ACCOUNT'),
        CREATE_TAG('GENERAL_JOURNAL'),
        CREATE_TAG('GENERAL_LEDGER'),
        CREATE_TAG('TRIAL_BALANCE'),
        CREATE_TAG('INCOME_STATEMENT'),
        CREATE_TAG('BALANCE_SHEET'),
        CREATE_TAG('DASHBOARD'),
      ],
    }),
  }),
});

export const {
  useGetOrderReturnListQuery,
  useGetSingleOrderReturnQuery,
  useGetOrderReturnSummaryQuery,
  useGetReturnableInvoiceQuery,
  useCreateOrderReturnMutation,
  useUpdateReturnStatusMutation,
} = invoiceReturnEndpoints;

export const useGetInvoiceReturnListQuery = useGetOrderReturnListQuery;
export const useGetSingleInvoiceReturnQuery = useGetSingleOrderReturnQuery;
export const useGetInvoiceReturnSummaryQuery = useGetOrderReturnSummaryQuery;
export const useCreateInvoiceReturnMutation = useCreateOrderReturnMutation;
export const useUpdateInvoiceReturnStatusMutation =
  useUpdateReturnStatusMutation;
