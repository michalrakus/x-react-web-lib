import React, {useState} from "react";
import {Dialog} from "primereact/dialog";
import {XLazyColumn, XLazyDataTable} from "./XLazyDataTable/XLazyDataTable";
import {xLocaleOption} from "./XLocale";
import {XUtils} from "./XUtils";
import {fetchAuditRowData, XAuditFormDialog} from "./XAuditFormDialog";

// browse of x_audit_row for one business row; double-click opens the snapshot in the same form
export const XAuditHistoryDialog = (props: {entity: string; rowId: number; form: JSX.Element; onHide: () => void}) => {

    const [auditObject, setAuditObject] = useState<any>(null);

    const onEdit = async (selectedRow: any) => {
        try {
            const rowData: any | null = await fetchAuditRowData(selectedRow.id);
            if (rowData != null) {
                setAuditObject(rowData);
            }
        }
        catch (e) {
            XUtils.showErrorMessage(xLocaleOption("auditNoSnapshot"), e);
        }
    };

    return (
        <Dialog className="x-dialog-without-header" visible={true} onHide={props.onHide}>
            <XLazyDataTable entity="XAuditRow" stateKey={`x-audit-history-${props.entity}`}
                            label={xLocaleOption("auditHistory")}
                            rows={30} sortField={[{field: "modifDate", order: -1}, {field: "id", order: -1}]}
                            customFilter={{where: "[entity] = :entity AND [rowId] = :rowId", params: {entity: props.entity, rowId: props.rowId}}}
                            onAddRow={false} onEdit={onEdit} editRowLabel={xLocaleOption('viewRow')} removeRow={false}
                            fullTextSearch={false} showExportRows={false}
                            scrollWidth="64rem" scrollHeight="40vh">
                <XLazyColumn field="id" header="ID" width="5rem"/>
                <XLazyColumn field="modifDate" header={xLocaleOption("auditModifDate")} width="12rem"/>
                <XLazyColumn field="modifXUser.name" header={xLocaleOption("auditModifUser")} width="14rem"/>
                <XLazyColumn field="removed" header={xLocaleOption("auditRemoved")} width="8rem"/>
            </XLazyDataTable>
            {auditObject !== null ? <XAuditFormDialog form={props.form} auditObject={auditObject} onHide={() => setAuditObject(null)}/> : null}
        </Dialog>
    );
};
