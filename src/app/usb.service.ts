/// <reference types="w3c-web-usb" />
// npm i @types/w3c-web-usb

import { Injectable, inject} from '@angular/core';
import { GlobalsService } from './globals.service';
import { UtilsService } from './utils.service';

import * as gConst from './gConst';
import * as gIF from './gIF';

const vID = 0x1915;
const pID = 0x1067;
const options: USBDeviceRequestOptions = {
    filters: [
        {vendorId: vID, productId: pID}
    ]
};

@Injectable({
    providedIn: 'root',
})
export class UsbService {

    usb_device = {} as USBDevice;
    valid_dev_flag = false;

    txBuf = new Uint8Array(64);
    rwBuf = new gIF.rwBuf_t();

    outFrames: Array<Uint8Array> = [];

    trash = 0;
    usbReadTmo: any;

    globals = inject(GlobalsService);
    utils = inject(UtilsService);

    constructor() {

        this.usbReadTmo = setTimeout(() => {
            this.usbRead();
        }, 100);

        setTimeout(() => {
            this.sendFrame();
        }, 100);

        setTimeout(()=>{
            this.requestDevice();
        }, 200);

        this.rwBuf.wrBuf = new DataView(this.txBuf.buffer);

        navigator.usb.ondisconnect = (event: USBConnectionEvent)=>{
            console.warn(event);
            this.valid_dev_flag = false;
            this.globals.usb_status.set(gConst.USB_CLOSE);
            this.globals.part_num.set(null);
            setTimeout(()=>{
                this.requestDevice();
            }, 1000);
        }
    }

    /***********************************************************************************************
     * fn          request_device
     *
     * brief
     *
     */
    async requestDevice() {

        try {
            let device = await navigator.usb.requestDevice(options);
            await device.open();
            await device.selectConfiguration(1);
            await device.claimInterface(0);

            this.usb_device = device;
            this.valid_dev_flag = true;
            this.globals.usb_status.set(gConst.USB_OPEN);

            clearTimeout(this.usbReadTmo);
            this.usbReadTmo = setTimeout(()=>{
                this.usbRead();
                setTimeout(()=>{
                    this.getPartNum();
                }, 100);
            }, 100);
        }
        catch(err) {
            console.error(err);
            setTimeout(()=>{
                this.requestDevice();
            }, 1000);
        }
    }

    /***********************************************************************************************
     * fn          usbRead
     *
     * brief
     *
     */
    async usbRead() {

        let tmo = 100;

        if(this.valid_dev_flag == true){
            try {
                const usbMsg = await this.usb_device.transferIn(1, 64);
                console.log(usbMsg);
                if(usbMsg.status == 'ok'){
                    this.processMsg(usbMsg);
                }
                else {
                    tmo = 1000;
                }
            }
            catch(err) {
                tmo = 1000;
                console.error(err);
            }
        }
        this.usbReadTmo = setTimeout(()=>{
            this.usbRead();
        }, tmo);
    }

    /***********************************************************************************************
     * fn          processMsg
     *
     * brief
     *
     */
    processMsg(usbMsg: USBInTransferResult) {

        let i = 0;
        this.rwBuf.rdBuf = usbMsg.data!;
        this.rwBuf.rdIdx = 0;

        const msgType = this.rwBuf.read_uint8();
        switch(msgType){
            case gConst.USB_PART_NUM_RSP: {
                let partNum = this.rwBuf.read_uint16_LE();
                this.globals.part_num.set(partNum);
                break;
            }
            case gConst.USB_NWK_PARAMS_RSP: {
                let params = {} as gIF.nwkParams_t;
                let chrCode = 0;
                let nwkKey = '';
                for(i = 0; i < 16; i++) {
                    chrCode = this.rwBuf.read_uint8();
                    if(chrCode != 0) {
                        nwkKey += String.fromCharCode(chrCode);
                    }
                }
                params.key = nwkKey;
                params.panId = this.rwBuf.read_uint8();
                params.ch = this.rwBuf.read_uint8();
                this.globals.nwk_params.set(params);
                break;
            }

            case gConst.USB_NODE_PARAMS_RSP: {
                this.globals.node_params.set(usbMsg.data!);
                this.utils.sendMsg(`node params rsp`, 'blue');
                break;
            }
        }
    }

    /***********************************************************************************************
     * @fn          getPartNum
     *
     * @brief
     *
     */
    getPartNum(){

        this.rwBuf.wrIdx = 0;
        this.utils.sendMsg('part_num_req', 'orange');

        this.rwBuf.write_uint8(gConst.USB_PART_NUM_REQ);
        const len = this.rwBuf.wrIdx;
        const frame = this.txBuf.slice(0, len);

        this.addOutFrame(frame);

    }

    /***********************************************************************************************
     * @fn          getNwkParams
     *
     * @brief
     *
     */
    getNwkParams(){

        this.rwBuf.wrIdx = 0;
        this.utils.sendMsg('nwk_params_req', 'orange');

        this.rwBuf.write_uint8(gConst.USB_NWK_PARAMS_REQ);
        const len = this.rwBuf.wrIdx;
        const frame = this.txBuf.slice(0, len);

        this.addOutFrame(frame);

    }

    /***********************************************************************************************
     * @fn          setNwkParams
     *
     * @brief
     *
     */
    setNwkParams(params: gIF.nwkParams_t){

        this.rwBuf.wrIdx = 0;
        this.utils.sendMsg('nwk_params_set', 'steelblue');

        this.rwBuf.write_uint8(gConst.USB_NWK_PARAMS_SET);
        for(let i = 0; i < 16; i++) {
            const chrCode = params.key.charCodeAt(i);
            if(chrCode) {
                this.rwBuf.write_uint8(chrCode);
            }
            else {
                this.rwBuf.write_uint8(0);
            }
        }
        this.rwBuf.write_uint8(params.panId);
        this.rwBuf.write_uint8(params.ch);

        const len = this.rwBuf.wrIdx;
        const frame = this.txBuf.slice(0, len);

        this.addOutFrame(frame);
    }

    /***********************************************************************************************
     * @fn          getNodeParams
     *
     * @brief
     *
     */
    getNodeParams(){

        this.rwBuf.wrIdx = 0;
        this.utils.sendMsg('node_params_req', 'orange');

        this.rwBuf.write_uint8(gConst.USB_NODE_PARAMS_REQ);
        const len = this.rwBuf.wrIdx;
        const frame = this.txBuf.slice(0, len);

        this.addOutFrame(frame);
    }

    /***********************************************************************************************
     * @fn          setNodeParams
     *
     * @brief
     *
     */
    setNodeParams(params: Uint8Array){

        this.rwBuf.wrIdx = 0;
        this.utils.sendMsg('node_params_set', 'steelblue');

        this.rwBuf.write_uint8(gConst.USB_NODE_PARAMS_SET);
        for(let i = 0; i < params.byteLength; i++) {
            this.rwBuf.write_uint8(params[i]);
        }

        const len = this.rwBuf.wrIdx;
        const frame = this.txBuf.slice(0, len);

        this.addOutFrame(frame);
    }

    /***********************************************************************************************
     * fn          addOutFrame
     *
     * brief
     *
     */
    addOutFrame(frame: Uint8Array) {
        this.outFrames.push(frame);
    }

    /***********************************************************************************************
     * fn          sendFrame
     *
     * brief
     *
     */
    async sendFrame() {

        if(this.outFrames.length && this.valid_dev_flag){
            try {
                const frame = this.outFrames.shift()!;
                const res = await this.usb_device.transferOut(1, frame);
                console.log(res);
            }
            catch(err) {
                console.error(err);
            }
        }
        setTimeout(() => {
            this.sendFrame();
        }, 100);
    }

    /***********************************************************************************************
     * fn          closeDevice
     *
     * brief
     *
     */
    async closeDevice() {

        if(this.valid_dev_flag == true){
            this.valid_dev_flag = false;
            try {
                await this.usb_device.releaseInterface(0);
                await this.usb_device.close();
                this.globals.usb_status.set(gConst.USB_CLOSE);
            }
            catch(err) {
                console.error(err);
            }
        }
    }

}
