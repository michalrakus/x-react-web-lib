import React from "react";
import {XFormDialog, XFormDialogState} from "./XFormDialog";
import {OperationType, XUtils} from "./XUtils";
import {xLocaleOption} from "./XLocale";

export async function fetchAuditRowData(auditRowId: number): Promise<any | null> {
    const rowData: any = await XUtils.fetch("x-audit-row-data", {id: auditRowId});
    if (rowData == null) {
        alert(xLocaleOption("auditNoSnapshot"));
        return null;
    }
    return rowData;
}

// read-only form filled from an audit snapshot (does not load the business row)
export const XAuditFormDialog = (props: {form: JSX.Element; auditObject: any; removedRow?: boolean; onHide: () => void}) => {

    const onSaveOrCancel = (_object: any, _objectChange: OperationType) => {
        props.onHide();
    };

    const dialogState: XFormDialogState = {
        opened: true,
        auditRow: true,
        auditRemovedRow: props.removedRow,
        auditObject: props.auditObject,
        onSaveOrCancel: onSaveOrCancel
    };

    return (
        <XFormDialog dialogState={dialogState} form={props.form}/>
    );
};
