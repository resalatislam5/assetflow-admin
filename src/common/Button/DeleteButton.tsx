import { Button, Popconfirm, Tooltip, type ButtonProps } from 'antd';
import Iconify from '../Table/Iconify';

interface Props extends ButtonProps {
  text?: string;
  icon?: string;
  can_delete?: boolean;
  popconfirmTitle?: string;
  popconfirmDescription?: string;
  onClick?: () => void;
}
const DeleteButton = ({
  text,
  icon,
  onClick,
  can_delete = true,
  popconfirmTitle,
  popconfirmDescription,
  ...rest
}: Props) => {
  return (
    <Tooltip title='Delete'>
      {can_delete && (
        <Popconfirm
          title={popconfirmTitle || 'Are you sure to delete this item?'}
          description={popconfirmDescription}
          onConfirm={onClick}
          okText='Yes'
          cancelText='No'
        >
          <Button {...rest} type='primary' danger size='small'>
            <Iconify icon={icon || 'ic:baseline-delete'} />
            {text}
          </Button>
        </Popconfirm>
      )}
    </Tooltip>
  );
};

export default DeleteButton;
