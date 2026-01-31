import * as gIF from './gIF';

export const BE = false;
export const LE = true;
export const HEAD_LEN = 5;
export const LEN_IDX = 2;
export const CRC_IDX = 4;

export const HOPS_MAX = 8;
export const INVALID_ADDR = 0xFE;

export const SL_START_CHAR = 0x01;
export const SL_ESC_CHAR = 0x02;
export const SL_END_CHAR = 0x03;

export const SL_MSG_LOG = 0x8001;
export const SL_MSG_TESTPORT = 0x0a09;
export const SL_MSG_USB_CMD = 0x0a0d;

export const USB_CLOSE = 0;
export const USB_OPEN = 1;

export const USB_CMD_KEEP_AWAKE = 0x01;
export const USB_CMD_FACTORY_RESET = 0x02;
export const USB_CMD_SOFTWARE_RESET = 0x03;
export const USB_CMD_RD_KEYS = 0x04;
export const USB_CMD_WR_KEYS = 0x05;
export const USB_CMD_RD_NODE_DATA_0 = 0x06;
export const USB_CMD_WR_NODE_DATA_0 = 0x0a;
export const USB_CMD_READ_PART_NUM = 0x0e;

export const USB_PART_NUM_REQ = 101;
export const USB_PART_NUM_RSP = 102;
export const USB_NWK_PARAMS_REQ = 103;
export const USB_NWK_PARAMS_RSP = 104;
export const USB_NWK_PARAMS_SET = 105;
export const USB_NODE_PARAMS_REQ = 106;
export const USB_NODE_PARAMS_RSP = 107;
export const USB_NODE_PARAMS_SET = 108;

export const USB_CMD_STATUS_OK = 0x00;
export const USB_CMD_STATUS_FAIL = 0x01;

