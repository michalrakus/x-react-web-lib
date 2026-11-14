import React, {useState} from "react";
import {XFormBase} from "./XFormBase";
import {xLocaleOption} from "./XLocale";
import {XButtonIconSmall} from "./XButtonIconSmall";
import {XUtilsMetadataCommon} from "../serverApi/XUtilsMetadataCommon";
import {XAuditHistoryDialog} from "./XAuditHistoryDialog";

export const XFormHeader = (props: {form?: XFormBase; label: string; appendNewRow: boolean; style?: React.CSSProperties;}) => {

    const [historyOpened, setHistoryOpened] = useState<boolean>(false);

    const label: string = props.label + (props.appendNewRow && props.form?.isAddRow() ? " - " + xLocaleOption('newRow') : "");
    const rowId: number | undefined = getAuditRowId(props.form);
    // hidden on an audit snapshot; the removed-row form is the exception (history of the removed row)
    const showHistory: boolean = props.form !== undefined && rowId !== undefined && isEntityAudited(props.form) && props.form.showAuditHistory()
        && (!props.form.isAuditRow() || props.form.isRemovedAuditRow());

    return (
        <div className="x-form-header" style={props.style}>
            <div style={{display: "flex", alignItems: "center"}}>
                <div>{label}</div>
                {showHistory ? <div style={{width: "4rem"}}/> : null}
                {showHistory ?
                    <XButtonIconSmall icon="pi pi-history" onClick={() => setHistoryOpened(true)}
                                      tooltip={xLocaleOption('auditHistory')} tooltipShowDelay={1000}/>
                : null}
            </div>
            {showHistory && historyOpened && props.form ?
                <XAuditHistoryDialog entity={props.form.getEntity()} rowId={rowId!}
                                     form={React.createElement(props.form.constructor as new () => XFormBase)}
                                     onHide={() => setHistoryOpened(false)}/>
            : null}
        </div>
    );
}

function isEntityAudited(form: XFormBase | undefined): boolean {
    if (form === undefined) {
        return false;
    }
    return XUtilsMetadataCommon.getXEntityMap()?.[form.getEntity()]?.audited === true;
}

function getAuditRowId(form: XFormBase | undefined): number | undefined {
    if (form === undefined || form.state.object == null) {
        return undefined;
    }
    const entityMap = XUtilsMetadataCommon.getXEntityMap();
    const idField: string | undefined = entityMap?.[form.getEntity()]?.idField;
    if (idField === undefined) {
        return undefined;
    }
    const rowId: any = form.state.object[idField];
    if (typeof rowId === "number") {
        return rowId;
    }
    return undefined;
}

XFormHeader.defaultProps = {
    appendNewRow: true
};
