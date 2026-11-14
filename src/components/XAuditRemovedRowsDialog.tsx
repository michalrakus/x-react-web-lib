import React, {useState} from "react";
import {Dialog} from "primereact/dialog";
import {XLazyColumn, XLazyDataTable} from "./XLazyDataTable/XLazyDataTable";
import {xLocaleOption} from "./XLocale";
import {XUtils} from "./XUtils";
import {fetchAuditRowData, XAuditFormDialog} from "./XAuditFormDialog";

// browse of removed rows of one entity; double-click opens the last snapshot (row_data of the removed marker is null)
export const XAuditRemovedRowsDialog = (props: {entity: string; form: JSX.Element; onHide: () => void}) => {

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
            <XLazyDataTable entity="XAuditRow" stateKey={`x-audit-removed-${props.entity}`}
                            label={xLocaleOption("removedRows")}
                            rows={30} sortField={[{field: "modifDate", order: -1}, {field: "id", order: -1}]}
                            customFilter={{where: "[entity] = :entity AND [removed] = :removed", params: {entity: props.entity, removed: true}}}
                            onAddRow={false} onEdit={onEdit} editRowLabel={xLocaleOption('viewRow')} removeRow={false}
                            fullTextSearch={false} showExportRows={false}
                            scrollWidth="64rem" scrollHeight="40vh">
                <XLazyColumn field="id" header="ID" width="5rem"/>
                <XLazyColumn field="rowId" header={xLocaleOption("auditRowId")} width="8rem"/>
                <XLazyColumn field="modifDate" header={xLocaleOption("auditModifDate")} width="12rem"/>
                <XLazyColumn field="modifXUser.name" header={xLocaleOption("auditModifUser")} width="14rem"/>
            </XLazyDataTable>
            {auditObject !== null ? <XAuditFormDialog form={props.form} auditObject={auditObject} removedRow={true} onHide={() => setAuditObject(null)}/> : null}
        </Dialog>
    );
};
