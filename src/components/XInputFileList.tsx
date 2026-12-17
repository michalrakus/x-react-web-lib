import React from "react";
import {Component} from "react";
import {FileUpload, FileUploadHandlerEvent} from "primereact/fileupload";
import {ProgressBar} from "primereact/progressbar";
import {XFormBase} from "./XFormBase";
import {XAssoc, XEntity} from "../serverApi/XEntityMetadata";
import {XUtils} from "./XUtils";
import {XObject} from "./XObject";
import {XButton} from "./XButton";
import {XButtonIconNarrow} from "./XButtonIconNarrow";
import {numberAsUI} from "../serverApi/XUtilsConversions";
import {xLocaleOption} from "./XLocale";
import {XFileJsonField} from "../serverApi/XFileJsonField";
import {XUtilsMetadataCommon} from "../serverApi/XUtilsMetadataCommon";

interface XFile {
    id: number;
    name: string;
    size: number;
    pathName?: string;
}

export interface XInputFileListProps {
    form: XFormBase;
    assocField: string;
    label?: string;
    labelOnTop?: boolean; // true - label is placed above the list of files, false - standard label on the left side (like other form components); default is XUtils.isMobile()
    labelStyle?: React.CSSProperties; // used also by XFormCol/XFormRow (prop labelStyle is propagated into child components)
    chooseLabel?: string;
    readOnly?: boolean;
    saveDest: "fileSystem" | "database";
    subdir?: string; // subdirectory, where to save uploaded file (for the case saveDest === "fileSystem")
    maxFileSize?: number; // maximum file size allowed in bytes
}

// the root div has className "x-inputfilelist" - the progress bar can be styled in css of the app, e.g.:
// .x-inputfilelist > .p-progressbar {height: 0.75rem; margin-top: 0.75rem; margin-bottom: 0.75rem;}
export class XInputFileList extends Component<XInputFileListProps> {

    public static defaultProps = {
        saveDest: "fileSystem"
    };

    fileUploadRef: any;

    props: XInputFileListProps;
    entity: string;
    idField: string;
    xFileField: string;
    labelOnTop: boolean;

    state: {
        uploadInProgress: boolean;
        progressState: number | undefined; // percentage of uploaded data of the currently uploaded file (0 - 100)
    };

    constructor(props: XInputFileListProps) {
        super(props);

        this.fileUploadRef = React.createRef();

        this.props = props;
        const xEntityForm: XEntity = XUtilsMetadataCommon.getXEntity(props.form.getEntity());
        const xAssocToMany: XAssoc = XUtilsMetadataCommon.getXAssocToMany(xEntityForm, props.assocField);
        this.entity = xAssocToMany.entityName;
        const xEntity = XUtilsMetadataCommon.getXEntity(this.entity);
        this.idField = xEntity.idField;
        this.xFileField = XUtilsMetadataCommon.getXAssocToOneByAssocEntity(xEntity, 'XFile').name;

        this.labelOnTop = props.labelOnTop ?? XUtils.isMobile();

        this.state = {
            uploadInProgress: false,
            progressState: undefined
        };

        this.onDownloadFile = this.onDownloadFile.bind(this);
        this.onRemoveFile = this.onRemoveFile.bind(this);
        this.uploadHandler = this.uploadHandler.bind(this);

        // notice: if the form renders this component only after the object is loaded (e.g. render returns null while object === null),
        // the form must add this field itself in its constructor, otherwise the assoc will not be loaded
        const fieldFilename = `${props.assocField}.${this.xFileField}.filename`;
        props.form.addField(fieldFilename);
    }

    async uploadHandler(event: FileUploadHandlerEvent) {

        const endpoint: string = this.props.saveDest === 'fileSystem' ? 'x-upload-file-into-file-system' : 'x-upload-file-into-db';

        for (const file of event.files) {
            // we check the size here, because if we set maxFileSize on the component FileUpload, too big file is not sent into this handler at all
            if (this.props.maxFileSize !== undefined && file.size > this.props.maxFileSize) {
                alert(xLocaleOption('fileUploadSizeToBig', {fileName: file.name, fileSize: XInputFileList.sizeInMB(file.size), maxFileSize: XInputFileList.sizeInMB(this.props.maxFileSize)}))
                continue; // go to the next file
            }
            // we upload the file to the server, the server inserts the row XFile and returns the inserted row - we add this row into the list form.object.<assocField>
            const jsonFieldValue: XFileJsonField = {
                filename: file.name,
                subdir: this.props.subdir,
                modifDate: new Date(),
                modifXUser: XUtils.getXToken()?.xUser?.id
            }

            this.setState({uploadInProgress: true, progressState: 0});

            let xFile: XFile;
            try {
                xFile = await XUtils.fetchFileWithProgress(endpoint, jsonFieldValue, file, (percent: number) => this.setState({progressState: percent}));
            }
            catch (e) {
                XUtils.showErrorMessage(xLocaleOption('fileUploadFailed', {fileName: file.name}), e);
                this.fileUploadRef.current.clear(); // clears the hidden input, so the user can choose the files again
                this.setState({uploadInProgress: false, progressState: undefined});
                return; // stops the upload of this file and of the next files
            }

            this.setState({uploadInProgress: false, progressState: undefined});

            const newFileItem: any = {};
            newFileItem[this.xFileField] = xFile;
            this.props.form.onTableAddRow(this.props.assocField, newFileItem, this.idField);
        }

        // clears event.files (hidden input type="file"), as a result the button "+Add" opens the dialog for choosing files
        this.fileUploadRef.current.clear();
    }

    static sizeInMB(size: number): string {
        const sizeInMB = size / (10 ** 6);
        return numberAsUI(sizeInMB, 2) + ' MB'; // we display 2 decimal places
    }

    async onDownloadFile(xFile: XFile) {
        XUtils.downloadFile('x-download-file',{xFileId: xFile.id}, xFile.name);
    }

    async onRemoveFile(fileItem: any) {
        // notice: we can not remove the row on the backend, because if the user leaves the form by Cancel button (or leaves the form at all),
        // the original state of the data/files must remain in the database (the rows/files are removed by saving the form)
        this.props.form.onTableRemoveRow(this.props.assocField, fileItem);
    }

    render() {
        const label = this.props.label ?? this.props.assocField;
        const readOnly = this.props.form.formReadOnlyBase(this.props.assocField) || (this.props.readOnly ?? false);

        const object: XObject | null = this.props.form.state.object;
        // the assoc can be undefined (e.g. the object was not loaded with this assoc)
        const fileItemList: any[] = (object !== null ? object[this.props.assocField] : undefined) ?? [];

        let elemList: JSX.Element[] = [];
        for (const fileItem of fileItemList) {
            const xFile: XFile = fileItem[this.xFileField];
            // p-inputgroup places the child elements into the row (display:flex)
            // TODO - use XButtonIconSmall for the remove button - problem is that we can not (quickly) set the class m-1 there
            elemList.push(
                <div key={fileItem[this.idField].toString()} className="p-inputgroup p-mb-1">
                    <XButton label={xFile.name} onClick={() => this.onDownloadFile(xFile)}/>
                    <XButtonIconNarrow icon="pi pi-times" onClick={() => this.onRemoveFile(fileItem)} disabled={readOnly}/>
                </div>
            );
        }

        if (this.state.uploadInProgress) {
            elemList.push(
                <ProgressBar key="x-progress-bar" value={this.state.progressState} showValue={false}/>
            );
        }

        // the button FileUpload is disabled during the upload, so the user can not start another upload
        const fileUpload: JSX.Element =
            <FileUpload ref={this.fileUploadRef} mode="basic" multiple auto customUpload uploadHandler={this.uploadHandler}
                        chooseLabel={this.props.chooseLabel ?? xLocaleOption('addRow')} className="m-1" disabled={readOnly || this.state.uploadInProgress}/>;

        if (this.labelOnTop) {
            // the root div places the child elements under each other (standard display:block), aligned to the left
            return (
                <div className="x-inputfilelist">
                    <label style={this.props.labelStyle}>{label}</label>
                    {elemList}
                    {fileUpload}
                </div>
            );
        }
        else {
            // standard label on the left side (like other form components), the list of files (+ progress bar + button) is on the right side
            // (div x-inputfilelist fills the rest of the row - the progress bar is not narrowed to the width of the button)
            return (
                <div className="field grid">
                    <label className="col-fixed" style={this.getLabelStyle()}>{label}</label>
                    <div className="x-inputfilelist" style={{flex: '1 1 0'}}>
                        {elemList}
                        {fileUpload}
                    </div>
                </div>
            );
        }
    }

    // the same default width as in XFormComponent.getLabelStyle()
    getLabelStyle(): React.CSSProperties {
        const labelStyle: React.CSSProperties = {...this.props.labelStyle};
        XUtils.addCssPropIfNotExists(labelStyle, {width: XUtils.FIELD_LABEL_WIDTH});
        return labelStyle;
    }
}
