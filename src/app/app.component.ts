import {
    Component,
    viewChild,
    inject,
    signal,
    effect,
    ViewContainerRef,
    ElementRef,
    ChangeDetectionStrategy
} from '@angular/core';

import { GlobalsService } from './globals.service';
import { UsbService } from './usb.service';
import { UtilsService } from './utils.service';

import { CommonModule } from '@angular/common';

import * as gIF from './gIF';
import * as gConst from './gConst';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [
        CommonModule,
    ],
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    host: {
        '(window:beforeunload)': 'closeComms()'
    },
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {

    viewRef = viewChild.required('dynamic', {read: ViewContainerRef});

    keyLabelRef = viewChild.required('keyLabel', {read: ElementRef});
    nwkKeyRef = viewChild.required('nwkKey', {read: ElementRef});

    panLabelRef = viewChild.required('panLabel',{read: ElementRef});
    panRef = viewChild.required('pan', {read: ElementRef});

    chLabelRef = viewChild.required('chLabel', {read: ElementRef});
    channelRef = viewChild.required('channel', {read: ElementRef});

    cbScroll = viewChild.required('cbScroll', {read: ElementRef});
    logList = viewChild.required('logList', {read: ElementRef});

    maxKeyLen = 16;
    minKeyLen = 16;
    minId = 1;
    maxId = 250;
    minCh = 11;
    maxCh = 26;

    logs = signal<Array<gIF.msgLogs_t>>([]);
    scrollFlag = false;

    partNum = 0;
    prevPartNum = -1;
    startFlag = true;

    trash = 1;

    nwkKey = '';
    savedKey = '';
    pan = 0;
    savedPan = 0;
    channel = 0;
    savedCh = 0;

    rdTmo: any;
    wrTmo: any;

    logMsgRef = effect(()=>{
        const msg = this.globals.log_msg();
        if(msg != null){
            setTimeout(()=>{
                this.logMsgEvent(msg);
            }, 0);
        }
    });

    partNumRef = effect(()=>{
        const part_num = this.globals.part_num();
        if(part_num != null){
            setTimeout(()=>{
                this.partNumEvent(part_num);
            }, 0);
        }
    });

    nwkParamsRef = effect(()=>{
        const params = this.globals.nwk_params();
        if(params != null){
            setTimeout(()=>{
                this.nwkParamsEvent(params);
            }, 0);
        }
    });

    usbStatusRef = effect(()=>{
        const status = this.globals.usb_status();
        if(status != null){
            setTimeout(()=>{
                this.usbStatusEvent(status);
            }, 0);
        }
    });

    devValidRef = effect(()=>{
        const dev_valid = this.globals.dev_valid();
        setTimeout(()=>{
            this.devValidEvent(dev_valid);
        }, 0);
    });

    usb = inject(UsbService);
    globals = inject(GlobalsService);
    utils = inject(UtilsService);

    constructor() {
        // ---
        setTimeout(() => {
            this.init();
        }, 0);
    }

    /***********************************************************************************************
     * fn          init
     *
     * brief
     *
     */
    init() {
        this.cbScroll().nativeElement.checked = true;
        this.scrollFlag = true;
    }

    /***********************************************************************************************
     * fn          usbStatusEvent
     *
     * brief
     *
     */
    usbStatusEvent(status: number){
        if(status == gConst.USB_CLOSE){
            this.prevPartNum = -1;
            this.startFlag = true;
            if(this.globals.part_num()){
                this.globals.part_num.set(null);
            }
            this.utils.sendMsg(`USB disconnected`, 'red');
        }
        if(status == gConst.USB_OPEN){
            this.utils.sendMsg(`USB opened`, 'red');
        }
    }

    /***********************************************************************************************
     * fn          devValidEvent
     *
     * brief
     *
     */
    async devValidEvent(status: number) {
        if(status == 0){
            this.prevPartNum = -1;
            this.startFlag = true;
            if(this.globals.part_num()){
                this.globals.part_num.set(null);
            }
        }
    }

    /***********************************************************************************************
     * fn          partNumEvent
     *
     * brief
     *
     */
    async partNumEvent(part_num: number) {

        this.partNum = part_num;

        console.log(`part number: ${part_num}`);

        if(this.partNum != this.prevPartNum) {
            this.prevPartNum = this.partNum;
            try {
                this.viewRef().clear();
            }
            catch(err) {
                console.log(err);
            }
            switch(this.partNum) {
                case this.globals.ZB_BRIDGE: {
                    const { ZB_Bridge_Component } = await import('./zb-bridge/zb-bridge');
                    this.viewRef().createComponent(ZB_Bridge_Component);
                    break;
                }
                case this.globals.SHT40_018: {
                    const { SHT40_018_Component } = await import('./sht40-018/sht40-018');
                    this.viewRef().createComponent(SHT40_018_Component);
                    break;
                }
                case this.globals.PB_SW_023: {
                    const { PB_023_Component } = await import('./pb-023/pb-023');
                    this.viewRef().createComponent(PB_023_Component);
                    break;
                }
                case this.globals.SSR_009: {
                    const { SSR_009_Component } = await import('./ssr-009/ssr-009');
                    this.viewRef().createComponent(SSR_009_Component);
                    break;
                }
                case this.globals.AQ_015: {
                    const { AQ_015_Component } = await import('./aq-015/aq-015');
                    this.viewRef().createComponent(AQ_015_Component);
                    break;
                }
                default:
                    break;
            }
        }

        if(this.startFlag == true) {
            this.startFlag = false;
            setTimeout(()=>{
                this.readNwkParams();
            }, 100);

            setTimeout(()=>{
                this.usb.getNodeParams();
            }, 150);

        }
    }

    /***********************************************************************************************
     * fn          closeComms
     *
     * brief
     *
     */
    async closeComms(){
        await this.usb.closeDevice();
    };

    /***********************************************************************************************
     * fn          nwkParamsEvent
     *
     * brief
     *
     */
    nwkParamsEvent(params: gIF.nwkParams_t) {

        this.utils.sendMsg('nwk_params_rsp', 'green');
        console.log(`nwk params: ${JSON.stringify(params)}`);

        this.nwkKey = params.key;
        this.savedKey = this.nwkKey;
        this.nwkKeyRef().nativeElement.value = this.nwkKey;
        this.keyLabelRef().nativeElement.style.color = 'gray';

        this.pan = params.panId;
        this.savedPan = this.pan;
        this.panRef().nativeElement.value = `${this.pan}`;
        if(this.pan == gConst.INVALID_ADDR){
            this.panLabelRef().nativeElement.style.color = 'red';
        }
        else {
            this.panLabelRef().nativeElement.style.color = 'gray';
        }
        this.channel = params.ch;
        this.savedCh = this.channel;
        this.channelRef().nativeElement.value = `${this.channel}`;
        this.chLabelRef().nativeElement.style.color = 'gray';
    }

    /***********************************************************************************************
     * fn          logMsgEvent
     *
     * brief
     *
     */
    logMsgEvent(msg: gIF.msgLogs_t) {
        let tmpArr = [...this.logs()];
        const logsLen = tmpArr.length;
        const last = tmpArr[logsLen - 1];
        if(logsLen && (last.id === 7) && (msg.id === 7)){
            tmpArr[logsLen - 1] = msg;
        }
        else {
            while(tmpArr.length >= 20) {
                tmpArr.shift();
            }
            tmpArr.push(msg);
        }
        this.logs.set(tmpArr);
        if(this.scrollFlag == true) {
            setTimeout(()=>{
                this.logList().nativeElement.scrollTop = this.logList().nativeElement.scrollHeight;
            }, 0);
        }
    }

    /***********************************************************************************************
     * fn          clearLogs
     *
     * brief
     *
     */
    clearLogs() {
        this.logs.set([]);
    }

    /***********************************************************************************************
     * fn          autoScroll
     *
     * brief
     *
     */
    autoScrollChange() {

        if(this.cbScroll().nativeElement.checked) {
            this.scrollFlag = true;
            this.logList().nativeElement.scrollTop = this.logList().nativeElement.scrollHeight;
        }
        else {
            this.scrollFlag = false;
        }
    }
    /***********************************************************************************************
     * fn          readNwkParams
     *
     * brief
     *
     */
    readNwkParams() {
        clearTimeout(this.rdTmo);
        this.rdTmo = setTimeout(()=>{
            this.usb.getNwkParams();
        }, 200);
    }

    /***********************************************************************************************
     * fn          writeNwkParams
     *
     * brief
     *
     */
    writeNwkParams() {
        clearTimeout(this.wrTmo);
        this.wrTmo = setTimeout(()=>{
            const params: gIF.nwkParams_t = {
                key: this.nwkKey,
                panId: this.pan,
                ch: this.channel
            }
            this.usb.setNwkParams(params);
            setTimeout(()=>{
                this.readNwkParams();
            }, 300);
        }, 200);
    }

    /***********************************************************************************************
     * @fn          onKeyChange
     *
     * @brief
     *
     */
    onKeyChange(newKey: string){

        console.log(`new key: ${newKey}`);

        const keyLen = newKey.length;
        if(newKey == '' || keyLen < this.minKeyLen) {
            return;
        }
        if(keyLen > this.maxKeyLen){
            this.nwkKeyRef().nativeElement.value = this.nwkKey;
            return;
        }
        this.nwkKey = newKey;

        if(this.nwkKey != this.savedKey){
            this.keyLabelRef().nativeElement.style.color = 'red';
        }
        else {
            this.keyLabelRef().nativeElement.style.color = 'gray';
        }
    }

    /***********************************************************************************************
     * @fn          onKeyBlur
     *
     * @brief
     *
     */
    onKeyBlur(newKey: string){

        console.log(`key blur: ${newKey}`);

        const keyLen = newKey.length;
        if(newKey == '' || (keyLen < this.minKeyLen)) {
            this.nwkKeyRef().nativeElement.value = this.nwkKey;
        }
    }

    /***********************************************************************************************
     * fn          onPanChange
     *
     * brief
     *
     */
    onPanChange(newPan: string){

        let pan = parseInt(newPan);

        if(Number.isNaN(pan) || (pan < this.minId)){
            return;
        }
        if(pan > this.maxId){
            this.panRef().nativeElement.value = `${this.pan}`;
            return;
        }
        console.log(`new pan: ${pan}`);

        this.pan = pan;
        this.panRef().nativeElement.value = `${pan}`;
        if(this.pan != this.savedPan){
            this.panLabelRef().nativeElement.style.color = 'red';
        }
        else {
            this.panLabelRef().nativeElement.style.color = 'gray';
        }
    }

    /***********************************************************************************************
     * fn          onPanBlur
     *
     * brief
     *
     */
    onPanBlur(newPan: string){

        let pan = parseInt(newPan);

        if(Number.isNaN(pan) || (pan < this.minId)){
            this.panRef().nativeElement.value = `${this.pan}`;
        }
    }
    /***********************************************************************************************
     * fn          onChChange
     *
     * brief
     *
     */
    onChChange(newCh: string){

        let ch = parseInt(newCh);

        if(Number.isNaN(ch) || (ch < this.minCh)){
            return;
        }
        if(ch > this.maxCh){
            this.channelRef().nativeElement.value = `${this.channel}`;
            return;
        }
        console.log(`new ch: ${ch}`);

        this.channel = ch;
        this.channelRef().nativeElement.value = `${ch}`;
        if(this.channel != this.savedCh){
            this.chLabelRef().nativeElement.style.color = 'red';
        }
        else {
            this.chLabelRef().nativeElement.style.color = 'gray';
        }
    }

    /***********************************************************************************************
     * fn          onChBlur
     *
     * brief
     *
     */
    onChBlur(newCh: string){

        let ch = parseInt(newCh);

        if(Number.isNaN(ch) || (ch < this.minCh)){
            this.channelRef().nativeElement.value = `${this.channel}`;
        }
    }
}
