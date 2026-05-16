import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { apiClient } from '../api/client';
import { Button } from '../../components/ui/button';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../components/ui/table';

interface FileUploadStatus {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'done' | 'error';
  batchId: number | null;
  errorMsg: string;
}

export default function ImportPage() {
  const [step, setStep] = useState(1);
  const [targetTable, setTargetTable] = useState('bom');
  const [fileStatuses, setFileStatuses] = useState<FileUploadStatus[]>([]);
  const [previews, setPreviews] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (acceptedFiles) => {
      const newStatuses = acceptedFiles.map(file => ({
        file,
        progress: 0,
        status: 'pending' as const,
        batchId: null,
        errorMsg: ''
      }));
      setFileStatuses(prev => [...prev, ...newStatuses]);
    }
  });

  const removeFile = (index: number) => {
    setFileStatuses(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (fileStatuses.length === 0) return;
    setLoading(true);
    setErrorMsg('');

    // Set all pending files to uploading
    setFileStatuses(prev => prev.map(fs => ({ ...fs, status: 'uploading', progress: 0 })));

    const uploadPromises = fileStatuses.map(async (fs, index) => {
      const formData = new FormData();
      formData.append('file', fs.file);
      formData.append('target_table', targetTable);

      try {
        const res = await apiClient.post('/import/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
            const percent = progressEvent.total
              ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
              : 0;
            setFileStatuses(prev => prev.map((item, i) =>
              i === index ? { ...item, progress: percent } : item
            ));
          }
        });
        
        setFileStatuses(prev => prev.map((item, i) =>
          i === index ? { ...item, status: 'done', progress: 100, batchId: res.data.batch_id } : item
        ));
        return { success: true, batchId: res.data.batch_id };
      } catch (err: any) {
        const msg = err.response?.data?.detail || err.message || '업로드 실패';
        setFileStatuses(prev => prev.map((item, i) =>
          i === index ? { ...item, status: 'error', errorMsg: msg } : item
        ));
        return { success: false, error: msg };
      }
    });

    await Promise.allSettled(uploadPromises);

    const successBatchIds = fileStatuses
      .map((fs, i) => {
        // We need to use the actual status from state after promises complete
        // But since state updates are async, we might need a better way or just re-check
        return fs; 
      });
    
    // Actually, I should use the results from Promise.allSettled or update a local copy
    // Let's refine this to be more robust.
    
    setLoading(false);
  };

  const proceedToPreview = async () => {
    const successBatchIds = fileStatuses
      .filter(fs => fs.status === 'done' && fs.batchId)
      .map(fs => fs.batchId!);

    if (successBatchIds.length === 0) {
      setErrorMsg('업로드에 성공한 파일이 없습니다.');
      return;
    }

    setLoading(true);
    try {
      const previewRes = await apiClient.post('/import/preview-multi', successBatchIds);
      setPreviews(previewRes.data.previews);
      setStep(2);
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || e.message || '미리보기 로드 실패');
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async () => {
    const batchIds = fileStatuses
      .filter(fs => fs.status === 'done' && fs.batchId)
      .map(fs => fs.batchId!);

    if (batchIds.length === 0) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiClient.post('/import/batches/process-multi', batchIds);
      setResults(res.data.results);
      setStep(3);
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || e.message || '처리 실패');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setStep(1);
    setFileStatuses([]);
    setPreviews([]);
    setResults([]);
    setErrorMsg('');
  };

  const handleFolderImportBom = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiClient.post('/import/folder/bom');
      setResults([{
        status: 'success',
        source_name: 'BOMDB Folder Import',
        records_inserted: `${res.data.success} files processed (Skipped: ${res.data.skipped}, Failed: ${res.data.failed})`
      }]);
      setStep(3);
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || e.message || 'BOM 폴더 Import 실패');
    } finally {
      setLoading(false);
    }
  };

  const handleFolderImportDp = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiClient.post('/import/folder/dp');
      setResults([{
        status: 'success',
        source_name: 'DPDB Folder Import',
        records_inserted: `${res.data.success} files processed (Skipped: ${res.data.skipped}, Failed: ${res.data.failed})`
      }]);
      setStep(3);
    } catch (e: any) {
      setErrorMsg(e.response?.data?.detail || e.message || 'DP 폴더 Import 실패');
    } finally {
      setLoading(false);
    }
  };

  const allFinished = fileStatuses.length > 0 && fileStatuses.every(fs => fs.status === 'done' || fs.status === 'error');
  const someSuccess = fileStatuses.some(fs => fs.status === 'done');

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">데이터 Import</h1>

      {errorMsg && (
        <div className="p-4 bg-red-100 text-red-700 rounded">
          {errorMsg}
        </div>
      )}

      {step === 1 && (
        <div className="bg-white p-6 rounded shadow space-y-6">
          <div>
            <h3 className="font-semibold mb-2">대상 테이블 선택</h3>
            <div className="flex space-x-4">
              <label className="flex items-center">
                <input type="radio" value="bom" checked={targetTable === 'bom'} onChange={() => setTargetTable('bom')} className="mr-2" disabled={loading || allFinished} />
                BOM
              </label>
              <label className="flex items-center">
                <input type="radio" value="daily_plan" checked={targetTable === 'daily_plan'} onChange={() => setTargetTable('daily_plan')} className="mr-2" disabled={loading || allFinished} />
                일일계획 (DP)
              </label>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-2">파일 업로드 (.xlsx, .csv)</h3>
            {!allFinished && (
              <div {...getRootProps()} className={`border-2 border-dashed rounded p-12 text-center cursor-pointer ${isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:bg-gray-50'}`}>
                <input {...getInputProps()} />
                <p className="text-gray-500">여기로 파일들을 드래그하거나 클릭하여 선택하세요.</p>
              </div>
            )}
            
            {fileStatuses.length > 0 && (
              <div className="mt-4 space-y-2">
                <h4 className="font-medium mb-2">파일 목록:</h4>
                {fileStatuses.map((fs, idx) => (
                  <div key={idx} className="flex items-center space-x-4 p-3 bg-gray-50 rounded">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{fs.file.name}</div>
                      <div className="text-xs text-gray-500">{(fs.file.size / 1024).toFixed(1)} KB</div>
                    </div>

                    <div className="flex-1">
                      <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div
                          className={`h-2.5 rounded-full transition-all duration-300 ${
                            fs.status === 'error' ? 'bg-red-500' :
                            fs.status === 'done' ? 'bg-green-500' :
                            'bg-blue-500'
                          }`}
                          style={{ width: `${fs.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="w-24 text-right text-sm">
                      {fs.status === 'pending' && (
                        <button onClick={() => removeFile(idx)} className="text-red-500 hover:underline">삭제</button>
                      )}
                      {fs.status === 'uploading' && <span className="text-blue-600 font-medium">{fs.progress}%</span>}
                      {fs.status === 'done' && <span className="text-green-600 font-medium">✅ 완료</span>}
                      {fs.status === 'error' && (
                        <span className="text-red-600 font-medium" title={fs.errorMsg}>❌ 실패</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-2">
            {allFinished ? (
              <>
                <Button variant="outline" onClick={reset}>다시 시작</Button>
                <Button onClick={proceedToPreview} disabled={!someSuccess || loading}>
                  {loading ? '로딩 중...' : '다음: 미리보기'}
                </Button>
              </>
            ) : (
              <Button onClick={handleUpload} disabled={fileStatuses.length === 0 || loading}>
                {loading ? '업로드 중...' : '업로드 시작'}
              </Button>
            )}
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="bg-white p-6 rounded shadow space-y-4">
          <h3 className="font-semibold text-lg border-b pb-2">서버 폴더 Import</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="border p-4 rounded bg-gray-50 flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-blue-700 mb-1">BOM 폴더 Import</h4>
                <p className="text-sm text-gray-500 mb-4">/test/AutoReport/BOMDB 경로의 모든 신규 엑셀 파일을 일괄 처리합니다.</p>
              </div>
              <Button onClick={handleFolderImportBom} disabled={loading} className="w-full">
                {loading ? '스캔 및 Import 중...' : '스캔 및 Import 실행'}
              </Button>
            </div>
            <div className="border p-4 rounded bg-gray-50 flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-blue-700 mb-1">DP 폴더 Import</h4>
                <p className="text-sm text-gray-500 mb-4">/test/AutoReport/DPDB 경로의 모든 신규 DP 엑셀/CSV 파일을 일괄 처리합니다.</p>
              </div>
              <Button onClick={handleFolderImportDp} disabled={loading} className="w-full">
                {loading ? '스캔 및 Import 중...' : '스캔 및 Import 실행'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {step === 2 && previews.length > 0 && (
        <div className="space-y-6">
          {previews.map((preview: any, idx: number) => {
            const statusInfo = fileStatuses.find(fs => fs.batchId === preview.batch_id);
            return (
              <div key={idx} className="bg-white p-6 rounded shadow space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">{statusInfo?.file.name || `Batch ${preview.batch_id}`} 미리보기</h3>
                  <div className="text-sm">
                    총 <span className="font-bold">{preview.total_rows}</span>행 
                    (유효: <span className="text-green-600">{preview.valid_rows}</span>, 
                    오류: <span className="text-red-600">{preview.invalid_rows}</span>)
                  </div>
                </div>

                <div className="overflow-x-auto border rounded max-h-[300px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-16">상태</TableHead>
                        {Object.keys(preview.preview[0]?.data || {}).map(k => (
                          <TableHead key={k}>{k}</TableHead>
                        ))}
                        <TableHead>오류 내용</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.preview.map((row: any) => (
                        <TableRow key={row.row_index} className={row.is_valid ? '' : 'bg-red-50'}>
                          <TableCell>{row.is_valid ? '✅' : '❌'}</TableCell>
                          {Object.values(row.data).map((val: any, i) => (
                            <TableCell key={i}>{String(val ?? '')}</TableCell>
                          ))}
                          <TableCell className="text-red-600 text-xs">{row.errors.join(', ')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            );
          })}

          <div className="flex justify-between bg-white p-4 rounded shadow">
            <Button variant="outline" onClick={reset} disabled={loading}>취소</Button>
            <Button onClick={handleProcess} disabled={loading || previews.some(p => p.invalid_rows > 0)}>
              {loading ? '처리 중...' : '일괄 처리 시작'}
            </Button>
          </div>
        </div>
      )}

      {step === 3 && results.length > 0 && (
        <div className="bg-white p-6 rounded shadow space-y-4 text-center">
          <h3 className="text-2xl text-green-600 font-bold mb-4">처리 결과</h3>
          <div className="space-y-2">
            {results.map((res: any, idx: number) => (
              <div key={idx} className={`p-4 rounded border ${res.status === 'success' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                <div className="font-semibold">{res.source_name}</div>
                {res.status === 'success' ? (
                  <div className="text-green-700">✓ {res.records_inserted}건 삽입됨</div>
                ) : (
                  <div className="text-red-700">❌ 처리 실패: {res.error_log?.error || '알 수 없는 오류'}</div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-6">
            <Button onClick={reset}>새로운 파일 Import</Button>
          </div>
        </div>
      )}
    </div>
  );
}