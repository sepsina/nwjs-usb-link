import {
    Component,
    ElementRef,
    inject,
    effect,
    viewChild
} from '@angular/core';
import { UsbService } from '../usb.service';
import { GlobalsService } from '../globals.service';

import * as gConst from '../gConst';
import * as gIF from '../gIF';

import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-ssr-009',
    standalone: true,
    imports: [
        CommonModule
    ],
    templateUrl: './ssr-009.html',
    styleUrls: ['./ssr-009.scss']
})
export class SSR_009_Component {

    repIntRef = viewChild.required('repInt', {read: ElementRef});
    repLabelRef = viewChild.required('repLabel', {read: ElementRef});

    minInt = 10;
    maxInt = 60;

    repInt = 0;
    savedRepInt = 0;

    txBuf = new Uint8Array(256);
    rwBuf = new gIF.rwBuf_t();

    rdTmo: any;
    wrTmo: any;

    usb = inject(UsbService);
    globals = inject(GlobalsService);

    nodeParamsRef = effect(()=>{
        const params = this.globals.node_params();
        if(params){
            setTimeout(()=>{
                this.nodeParamsEvent(params);
            }, 0);
        }
    });

    constructor() {
        this.rwBuf.wrBuf = new DataView(this.txBuf.buffer);
    }

    /***********************************************************************************************
         * fn          nodeParamsEvent
         *
         * brief
         *
         */
        nodeParamsEvent(params: DataView) {

            this.rwBuf.rdBuf = params;
            this.rwBuf.rdIdx = 0;

            const msgType = this.rwBuf.read_uint8();
            if(msgType == gConst.USB_NODE_PARAMS_RSP){
                const partNum = this.rwBuf.read_uint16_LE();
                if(partNum == this.globals.SSR_009) {
                    this.repInt = this.rwBuf.read_uint8();
                    this.savedRepInt = this.repInt;
                    this.repIntRef().nativeElement.value = `${this.repInt}`;
                    this.repLabelRef().nativeElement.style.color = 'gray';
                }
            }
        }

    /***********************************************************************************************
     * fn          rdNodeData_0
     *
     * brief
     *
     */
    rdNodeData_0() {

        clearTimeout(this.rdTmo);
        this.rdTmo = setTimeout(()=>{
            this.usb.getNodeParams();
        }, 200);
    }

    /***********************************************************************************************
     * fn          wrNodeData_0
     *
     * brief
     *
     */
    wrNodeData_0() {

        clearTimeout(this.wrTmo);
        this.wrTmo = setTimeout(()=>{
            this.rwBuf.wrIdx = 0;

            this.rwBuf.write_uint32_LE(this.globals.SSR_009);
            this.rwBuf.write_uint8(this.repInt);

            const len = this.rwBuf.wrIdx
            const params = this.txBuf.slice(0, len);

            this.usb.setNodeParams(params);
            this.rdNodeData_0();
        }, 200);
    }

    /***********************************************************************************************
     * fn          onIntChange
     *
     * brief
     *
     */
    onIntChange(newVal: string){

        let rep_int = parseInt(newVal);

        if(Number.isNaN(rep_int) || (rep_int < this.minInt)){
            return;
        }
        if(rep_int > this.maxInt){
            this.repIntRef().nativeElement.value = `${this.repInt}`;
            return;
        }
        this.repInt = rep_int;
        this.repIntRef().nativeElement.value = `${rep_int}`;
        if(this.repInt != this.savedRepInt){
            this.repLabelRef().nativeElement.style.color = 'red';
        }
        else {
            this.repLabelRef().nativeElement.style.color = 'gray';
        }
    }

    /***********************************************************************************************
     * fn          onIntBlur
     *
     * brief
     *
     */
    onIntBlur(newVal: string){

        let rep_int = parseInt(newVal);

        if(Number.isNaN(rep_int) || (rep_int < this.minInt)){
            this.repIntRef().nativeElement.value = `${this.repInt}`;
        }
    }

}
