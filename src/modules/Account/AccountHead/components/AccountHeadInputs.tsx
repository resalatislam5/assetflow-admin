import { Button, Col, Form, Input, Row, Select } from 'antd';
import type { FormInstance } from 'antd/es/form/Form';
import { useEffect } from 'react';
import { TreeSelectAccountHead } from '../../../../common/SelectWithApi/Select';
import { useGetAccountHeadTreeQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import type { IAccountHeadTreeNode } from '../../../../common/SelectWithApi/selectTypes';
import {
  ACCOUNT_HEAD_CATEGORY_OPTIONS,
  ACCOUNT_HEAD_STATUS_OPTIONS,
  type AccountHeadCategory,
  type ICreateAccountHead,
} from '../types/accountHeadTypes';

type Props = {
  form: FormInstance<ICreateAccountHead>;
  onFinish: (values: ICreateAccountHead) => void;
  loading?: boolean;
  editMode?: boolean;
  excludeId?: number;
};

const findHeadCategoryById = (
  nodes: IAccountHeadTreeNode[] | undefined,
  targetId: number,
): AccountHeadCategory | undefined => {
  if (!nodes?.length) return undefined;
  for (const node of nodes) {
    if (!node.is_account && Number(node.id) === targetId) {
      return node.account_category as AccountHeadCategory;
    }
    const found = findHeadCategoryById(node.children, targetId);
    if (found) return found;
  }
  return undefined;
};

const AccountHeadInputs = ({
  form,
  onFinish,
  loading,
  editMode = false,
  excludeId,
}: Props) => {
  const { data: treeRes } = useGetAccountHeadTreeQuery();
  const selectedParentId = Form.useWatch('parent_id', form);

  useEffect(() => {
    if (selectedParentId) {
      const matchedCategory = findHeadCategoryById(
        treeRes?.data,
        Number(selectedParentId),
      );
      if (matchedCategory) {
        form.setFieldValue('account_category', matchedCategory);
      }
    }
  }, [selectedParentId, treeRes?.data, form]);

  return (
    <Form
      form={form}
      layout='vertical'
      onFinish={onFinish}
      initialValues={{ status: 'ACTIVE' }}
    >
      <Row gutter={16}>
        <Col xs={24} md={14}>
          <Form.Item
            name='name'
            label='Head Name'
            rules={[
              { required: true, message: 'Head name is required' },
              { whitespace: true, message: 'Head name cannot be empty' },
              { max: 150, message: 'Head name must be at most 150 characters' },
            ]}
          >
            <Input placeholder='Enter account head name' maxLength={150} />
          </Form.Item>
        </Col>
        <Col xs={24} md={10}>
          <Form.Item
            name='code'
            label='Head Code'
            rules={[
              { max: 50, message: 'Head code must be at most 50 characters' },
            ]}
          >
            <Input placeholder='e.g. 5210 (optional)' maxLength={50} />
          </Form.Item>
        </Col>

        <TreeSelectAccountHead
          xs={24}
          md={12}
          name='parent_id'
          label='Parent Head'
          placeholder='Select parent head (optional)'
          allowClear
          headsOnly
          excludeId={excludeId}
        />

        <Col xs={24} md={12}>
          <Form.Item
            name='account_category'
            label='Account Category'
            rules={[
              { required: true, message: 'Account category is required' },
            ]}
            extra={
              selectedParentId
                ? 'Inherited automatically from the selected parent head'
                : undefined
            }
          >
            <Select
              placeholder='Select category'
              options={ACCOUNT_HEAD_CATEGORY_OPTIONS}
              disabled={Boolean(selectedParentId)}
            />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item
            name='status'
            label='Status'
            rules={[{ required: true, message: 'Status is required' }]}
          >
            <Select
              placeholder='Select status'
              options={ACCOUNT_HEAD_STATUS_OPTIONS}
            />
          </Form.Item>
        </Col>
      </Row>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
        <Button type='primary' htmlType='submit' loading={loading}>
          {editMode ? 'Update Account Head' : 'Create Account Head'}
        </Button>
      </div>
    </Form>
  );
};

export default AccountHeadInputs;
