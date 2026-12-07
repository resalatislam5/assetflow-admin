import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  ICreateCustomerRefund,
  ICustomerRefundDetail,
  ICustomerRefundListItem,
  ICustomerRefundQuery,
  ICustomerRefundSummary,
  ICustomerRefundSummaryQuery,
  IUpdateCustomerRefundStatus,
} from '../types/customerRefundTypes';

const customerRefundEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getCustomerRefundList: build.query<
      Response<ICustomerRefundListItem[]>,
      ICustomerRefundQuery
    >({
      query: (query) => ({
        url: '/admin/customer-refunds',
        params: query,
      }),
      providesTags: () => [
        CREATE_TAG('CUSTOMER_REFUND'),
        CREATE_TAG('CUSTOMER_LEDGER'),
        CREATE_TAG('ORDER'),
      ],
    }),
    getSingleCustomerRefund: build.query<
      Response<ICustomerRefundDetail>,
      string | number
    >({
      query: (id) => ({
        url: `/admin/customer-refunds/${id}`,
      }),
      providesTags: () => [
        CREATE_TAG('CUSTOMER_REFUND'),
        CREATE_TAG('CUSTOMER_LEDGER'),
        CREATE_TAG('ORDER'),
      ],
    }),
    getCustomerRefundSummary: build.query<
      Response<ICustomerRefundSummary>,
      ICustomerRefundSummaryQuery | void
    >({
      query: (query) => ({
        url: '/admin/customer-refunds/summary',
        params: query || {},
      }),
      providesTags: () => [CREATE_TAG('CUSTOMER_REFUND')],
    }),
    createCustomerRefund: build.mutation<
      Response<{ id: number; refund_number: string }>,
      FormData | ICreateCustomerRefund
    >({
      query: (body) => ({
        url: '/admin/customer-refunds',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('CUSTOMER_REFUND'),
        CREATE_TAG('CUSTOMER_LEDGER'),
        CREATE_TAG('ORDER'),
        CREATE_TAG('INVOICE'),
        CREATE_TAG('INVOICE_RETURN'),
        CREATE_TAG('ORDER_RETURN'),
        CREATE_TAG('CUSTOMER'),
        CREATE_TAG('ACCOUNT'),
        CREATE_TAG('CASH_DRAWER'),
      ],
    }),
    updateCustomerRefundStatus: build.mutation<
      Response<{ id: number; status: string }>,
      IUpdateCustomerRefundStatus
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/customer-refunds/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: () => [
        CREATE_TAG('CUSTOMER_REFUND'),
        CREATE_TAG('CUSTOMER_LEDGER'),
        CREATE_TAG('ORDER'),
        CREATE_TAG('INVOICE'),
        CREATE_TAG('INVOICE_RETURN'),
        CREATE_TAG('ORDER_RETURN'),
        CREATE_TAG('CUSTOMER'),
        CREATE_TAG('ACCOUNT'),
        CREATE_TAG('CASH_DRAWER'),
      ],
    }),
    deleteCustomerRefund: build.mutation<Response<string>, string | number>({
      query: (id) => ({
        url: `/admin/customer-refunds/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: () => [
        CREATE_TAG('CUSTOMER_REFUND'),
        CREATE_TAG('CUSTOMER_LEDGER'),
        CREATE_TAG('ORDER'),
        CREATE_TAG('INVOICE'),
        CREATE_TAG('INVOICE_RETURN'),
        CREATE_TAG('ORDER_RETURN'),
        CREATE_TAG('CUSTOMER'),
        CREATE_TAG('ACCOUNT'),
        CREATE_TAG('CASH_DRAWER'),
      ],
    }),
  }),
});

export const {
  useGetCustomerRefundListQuery,
  useGetSingleCustomerRefundQuery,
  useGetCustomerRefundSummaryQuery,
  useCreateCustomerRefundMutation,
  useUpdateCustomerRefundStatusMutation,
  useDeleteCustomerRefundMutation,
} = customerRefundEndpoints;

