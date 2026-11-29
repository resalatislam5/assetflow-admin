import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  ISupplierLedgerItem,
  ISupplierLedgerQuery,
  ISupplierLedgerSummary,
} from '../types/supplierLedgerTypes';

type SupplierLedgerResponse = Response<ISupplierLedgerItem[]> & {
  summary?: ISupplierLedgerSummary;
};

const supplierLedgerEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getSupplierLedger: build.query<SupplierLedgerResponse, ISupplierLedgerQuery>({
      query: (query) => ({
        url: '/report/supplier-ledger',
        params: query,
      }),
      providesTags: () => [
        CREATE_TAG('SUPPLIER_LEDGER'),
        CREATE_TAG('SUPPLIER'),
      ],
    }),
    getSupplierBalance: build.query<Response<ISupplierLedgerSummary>, number | string>({
      query: (id) => ({
        url: `/report/supplier-ledger/balance/${id}`,
      }),
      providesTags: () => [CREATE_TAG('SUPPLIER_LEDGER')],
    }),
  }),
});

export const { useGetSupplierLedgerQuery, useGetSupplierBalanceQuery } = supplierLedgerEndpoints;
