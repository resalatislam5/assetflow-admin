import { api } from '../../../../app/api/api';
import { CREATE_TAG } from '../../../../app/utils/CreateTags';
import type { Response } from '../../../../common/types/common.type';
import type {
  IAccountHeadList,
  IAccountHeadQuery,
  IAccountHeadSingle,
  ICreateAccountHead,
  IUpdateAccountHead,
} from '../types/accountHeadTypes';

const AccountHeadEndpoints = api.injectEndpoints({
  endpoints: (build) => ({
    getAccountHeadList: build.query<
      Response<IAccountHeadList[]>,
      IAccountHeadQuery
    >({
      query: (params) => ({
        url: '/admin/account-heads',
        params,
      }),
      providesTags: () => [CREATE_TAG('ACCOUNT_HEAD')],
    }),

    getSingleAccountHead: build.query<
      Response<IAccountHeadSingle>,
      string | number
    >({
      query: (id) => ({
        url: `/admin/account-heads/${id}`,
      }),
      providesTags: () => [CREATE_TAG('ACCOUNT_HEAD')],
    }),

    createAccountHead: build.mutation<
      Response<{ id: number }>,
      ICreateAccountHead
    >({
      query: (body) => ({
        url: '/admin/account-heads',
        method: 'POST',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('ACCOUNT_HEAD')],
    }),

    updateAccountHead: build.mutation<
      Response<{ id: number }>,
      { body: IUpdateAccountHead; id: string | number }
    >({
      query: ({ body, id }) => ({
        url: `/admin/account-heads/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: () => [CREATE_TAG('ACCOUNT_HEAD')],
    }),

    deleteAccountHead: build.mutation<Response<{ id: number }>, string | number>(
      {
        query: (id) => ({
          url: `/admin/account-heads/${id}`,
          method: 'DELETE',
        }),
        invalidatesTags: () => [CREATE_TAG('ACCOUNT_HEAD')],
      },
    ),
  }),
});

export const {
  useGetAccountHeadListQuery,
  useGetSingleAccountHeadQuery,
  useCreateAccountHeadMutation,
  useUpdateAccountHeadMutation,
  useDeleteAccountHeadMutation,
} = AccountHeadEndpoints;
