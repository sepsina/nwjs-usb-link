import {
    Component,
    ViewChild,
    ElementRef,
    inject,
    effect
} from '@angular/core';
import { UsbService } from '../usb.service';
import { EventsService } from '../events.service';
import { GlobalsService } from '../globals.service';
import * as gIF from '../gIF';

import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-pb-023',
    standalone: true,
    imports: [
        CommonModule
    ],
    templateUrl: './pb-023.html',
    styleUrls: ['./pb-023.scss']
})
export class PB_023_Component {

    @ViewChild('repInt') repIntRef!: ElementRef;
    @ViewChild('repLabel') repLabelRef!: ElementRef;

    minInt = 1;
    maxInt = 10;

    repInt = 0;
    savedRepInt = 0;

    txBuf = new Uint8Array(256);
    rwBuf = new gIF.rwBuf_t();

    rdTmo: any;
    wrTmo: any;

    usb = inject(UsbService);
    events = inject(EventsService);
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

        this.rwBuf.read_uint8(); // skip msg type
        const partNum = this.rwBuf.read_uint32_LE();
        if(partNum == this.globals.PB_SW_023) {
            this.repInt = this.rwBuf.read_uint8();
            this.savedRepInt = this.repInt;
            this.repIntRef.nativeElement.value = `${this.repInt}`;
            this.repLabelRef.nativeElement.style.color = 'gray';
        }
    }

    /***********************************************************************************************
     * fn          ngOnInit
     *
     * brief
     *
     *
    ngOnInit(): void {

        this.events.subscribe('rdNodeDataRsp', (msg: Uint8Array)=>{
            this.rwBuf.rdBuf = new DataView(msg.buffer);
            this.rwBuf.rdIdx = 0;
            const partNum = this.rwBuf.read_uint32_LE();
            if(partNum == this.globals.PB_SW_023) {
                this.repInt = this.rwBuf.read_uint8();
                this.savedRepInt = this.repInt;
                this.repIntRef.nativeElement.value = `${this.repInt}`;
                this.repLabelRef.nativeElement.style.color = 'gray';
            }
        });
    }
    */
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

            //this.rwBuf.write_uint32_LE(this.globals.PB_SW_023);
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
            this.repIntRef.nativeElement.value = `${this.repInt}`;
            return;
        }
        console.log(`new rep interval: ${rep_int}`);

        this.repInt = rep_int;
        this.repIntRef.nativeElement.value = `${rep_int}`;
        if(this.repInt != this.savedRepInt){
            this.repLabelRef.nativeElement.style.color = 'red';
        }
        else {
            this.repLabelRef.nativeElement.style.color = 'gray';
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
            this.repIntRef.nativeElement.value = `${this.repInt}`;
        }
    }

}
