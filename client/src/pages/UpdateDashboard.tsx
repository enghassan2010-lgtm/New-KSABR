import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { toast } from "sonner";
import NProgress from "nprogress";

interface DailyMetric {
  id?: number;
  dataDate: string;
  forecastedFinish: string;
  plannedProgress: number;
  actualProgress: number;
  executedWorksValue: number;
  pqi: number;
  hsepi: number;
  safeManHours: number;
  averageManpower: number;
  isNew?: boolean;
  isModified?: boolean;
}

export default function UpdateDashboard() {
  console.log('🔥🔥🔥 UpdateDashboard component loaded - VERSION 4.0 with useRef 🔥🔥🔥');
  const [metrics, setMetrics] = useState<DailyMetric[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Refs for buttons
  const saveButtonRef = useRef<HTMLButtonElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  
  // Fetch all daily metrics
  const { data: dailyMetricsData } = trpc.dashboard.getAllDaily.useQuery();

  useEffect(() => {
    if (dailyMetricsData) {
      const formattedMetrics = dailyMetricsData.map((metric: any) => ({
        id: metric.id,
        dataDate: metric.dataDate,
        forecastedFinish: metric.forecastedFinish || "",
        plannedProgress: metric.plannedProgress || 0,
        actualProgress: metric.actualProgress || 0,
        executedWorksValue: metric.executedWorksValue || 0,
        pqi: metric.pqi || 0,
        hsepi: metric.hsepi || 0,
        safeManHours: metric.safeManHours || 0,
        averageManpower: metric.averageManpower || 0,
        isNew: false,
        isModified: false,
      }));
      setMetrics(formattedMetrics);
      setLoading(false);
    }
  }, [dailyMetricsData]);

  // Add new row
  const handleAddRow = () => {
    const newRow: DailyMetric = {
      dataDate: "",
      forecastedFinish: "",
      plannedProgress: 0,
      actualProgress: 0,
      executedWorksValue: 0,
      pqi: 0,
      hsepi: 0,
      safeManHours: 0,
      averageManpower: 0,
      isNew: true,
      isModified: false,
    };
    setMetrics([...metrics, newRow]);
  };

  // Update cell value
  const handleCellChange = (index: number, field: keyof DailyMetric, value: any) => {
    console.log('handleCellChange called:', { index, field, value });
    const updatedMetrics = [...metrics];
    const isNew = updatedMetrics[index].isNew || false;
    console.log('isNew:', isNew, 'will set isModified to:', !isNew);
    updatedMetrics[index] = {
      ...updatedMetrics[index],
      [field]: value,
      isModified: !isNew, // Mark as modified if not new
    };
    console.log('Updated metric:', updatedMetrics[index]);
    setMetrics(updatedMetrics);
  };

  // Delete row
  const handleDeleteRow = (index: number) => {
    const updatedMetrics = metrics.filter((_, i) => i !== index);
    setMetrics(updatedMetrics);
  };

  // Save all changes
  const updateDailyMetrics = trpc.dashboard.updateDaily.useMutation();

  const [, setLocation] = useLocation();

  // Save single row
  const handleSaveSingle = async (index: number) => {
    console.log('handleSaveSingle called for index:', index);
    try {
      NProgress.start();

      const metric = metrics[index];
      console.log('Saving metric:', metric);

      await updateDailyMetrics.mutateAsync({
        dataDate: metric.dataDate,
        forecastedFinish: metric.forecastedFinish,
        plannedProgress: String(metric.plannedProgress),
        actualProgress: String(metric.actualProgress),
        executedWorksValue: String(metric.executedWorksValue),
        pqi: String(metric.pqi),
        hsepi: String(metric.hsepi),
        safeManHours: String(metric.safeManHours),
        averageManpower: String(metric.averageManpower),
      });

      toast.success("تم حفظ السجل بنجاح");

      // Mark as saved (not new, not modified)
      const updatedMetrics = [...metrics];
      updatedMetrics[index] = {
        ...updatedMetrics[index],
        isNew: false,
        isModified: false,
      };
      setMetrics(updatedMetrics);

      NProgress.done();
    } catch (error) {
      console.error("Save error:", error);
      toast.error("فشل في حفظ البيانات");
      NProgress.done();
    }
  };

  const handleSaveAll = async () => {
    console.log('handleSaveAll called!');
    console.log('All metrics:', metrics);
    try {
      NProgress.start();

      // Get only modified or new rows
      const rowsToSave = metrics.filter((metric) => metric.isNew || metric.isModified);
      console.log('Rows to save:', rowsToSave);

      if (rowsToSave.length === 0) {
      toast.info("لا توجد تعديلات للحفظ");
        NProgress.done();
        return;
      }

      // Save each row
      for (const metric of rowsToSave) {
        await updateDailyMetrics.mutateAsync({
          dataDate: metric.dataDate,
          forecastedFinish: metric.forecastedFinish,
          plannedProgress: String(metric.plannedProgress),
          actualProgress: String(metric.actualProgress),
          executedWorksValue: String(metric.executedWorksValue),
          pqi: String(metric.pqi),
          hsepi: String(metric.hsepi),
          safeManHours: String(metric.safeManHours),
          averageManpower: String(metric.averageManpower),
        });
      }

      toast.success(`تم حفظ ${rowsToSave.length} سجل بنجاح`);

      NProgress.done();
      setLocation("/");
    } catch (error) {
      console.error("Save error:", error);
      toast.error("فشل في حفظ البيانات");
      NProgress.done();
    }
  };

  // Attach event listeners using useEffect
  useEffect(() => {
    const saveButton = saveButtonRef.current;
    const addButton = addButtonRef.current;
    const cancelButton = cancelButtonRef.current;

    if (saveButton) {
      const saveHandler = () => {
        console.log('Save button clicked via addEventListener!');
        handleSaveAll();
      };
      saveButton.addEventListener('click', saveHandler);
      return () => saveButton.removeEventListener('click', saveHandler);
    }
  }, [metrics]); // Re-attach when metrics change

  useEffect(() => {
    const addButton = addButtonRef.current;
    if (addButton) {
      const addHandler = () => {
        console.log('Add button clicked via addEventListener!');
        handleAddRow();
      };
      addButton.addEventListener('click', addHandler);
      return () => addButton.removeEventListener('click', addHandler);
    }
  }, [metrics]);

  useEffect(() => {
    const cancelButton = cancelButtonRef.current;
    if (cancelButton) {
      const cancelHandler = () => {
        console.log('Cancel button clicked via addEventListener!');
        setLocation("/");
      };
      cancelButton.addEventListener('click', cancelHandler);
      return () => cancelButton.removeEventListener('click', cancelHandler);
    }
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>تحديث بيانات المشروع (Daily Metrics)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex gap-2">
            <button
              ref={addButtonRef}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              + إضافة يوم جديد
            </button>
            <button
              ref={saveButtonRef}
              type="button"
              disabled={updateDailyMetrics.isPending}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {updateDailyMetrics.isPending ? "جاري الحفظ..." : "💾 حفظ كل التعديلات"}
            </button>
            <button
              ref={cancelButtonRef}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            >
              إلغاء
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 px-2 py-2 text-sm">التاريخ</th>
                  <th className="border border-gray-300 px-2 py-2 text-sm">تاريخ الانتهاء المتوقع</th>
                  <th className="border border-gray-300 px-2 py-2 text-sm">التقدم المخطط (%)</th>
                  <th className="border border-gray-300 px-2 py-2 text-sm">التقدم الفعلي (%)</th>
                  <th className="border border-gray-300 px-2 py-2 text-sm">قيمة الأعمال المنفذة</th>
                  <th className="border border-gray-300 px-2 py-2 text-sm">PQI</th>
                  <th className="border border-gray-300 px-2 py-2 text-sm">HSEPI</th>
                  <th className="border border-gray-300 px-2 py-2 text-sm">Safe Man Hours</th>
                  <th className="border border-gray-300 px-2 py-2 text-sm">Average Manpower</th>
                  <th className="border border-gray-300 px-2 py-2 text-sm">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {metrics.map((metric, index) => (
                  <tr
                    key={index}
                    className={metric.isNew ? "bg-green-50" : metric.isModified ? "bg-yellow-50" : ""}
                  >
                    <td className="border border-gray-300 px-2 py-1">
                      <input
                        type="date"
                        value={metric.dataDate}
                        onChange={(e) => handleCellChange(index, "dataDate", e.target.value)}
                        className="w-full px-2 py-1 border rounded"
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-1">
                      <input
                        type="date"
                        value={metric.forecastedFinish}
                        onChange={(e) => handleCellChange(index, "forecastedFinish", e.target.value)}
                        className="w-full px-2 py-1 border rounded"
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-1">
                      <input
                        type="number"
                        step="0.01"
                        value={metric.plannedProgress}
                        onChange={(e) => handleCellChange(index, "plannedProgress", parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1 border rounded"
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-1">
                      <input
                        type="number"
                        step="0.01"
                        value={metric.actualProgress}
                        onChange={(e) => handleCellChange(index, "actualProgress", parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1 border rounded"
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-1">
                      <input
                        type="number"
                        value={metric.executedWorksValue}
                        onChange={(e) => handleCellChange(index, "executedWorksValue", parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1 border rounded"
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-1">
                      <input
                        type="number"
                        step="0.1"
                        value={metric.pqi}
                        onChange={(e) => handleCellChange(index, "pqi", parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1 border rounded"
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-1">
                      <input
                        type="number"
                        step="0.1"
                        value={metric.hsepi}
                        onChange={(e) => handleCellChange(index, "hsepi", parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1 border rounded"
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-1">
                      <input
                        type="number"
                        value={metric.safeManHours}
                        onChange={(e) => handleCellChange(index, "safeManHours", parseInt(e.target.value) || 0)}
                        className="w-full px-2 py-1 border rounded"
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-1">
                      <input
                        type="number"
                        value={metric.averageManpower}
                        onChange={(e) => handleCellChange(index, "averageManpower", parseInt(e.target.value) || 0)}
                        className="w-full px-2 py-1 border rounded"
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-1 text-center">
                      <div className="flex gap-1 justify-center">
                        <button
                          onClick={() => handleSaveSingle(index)}
                          disabled={updateDailyMetrics.isPending}
                          className="px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm disabled:opacity-50"
                          title="حفظ هذا السطر"
                        >
                          💾
                        </button>
                        <button
                          onClick={() => handleDeleteRow(index)}
                          className="px-2 py-1 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                          title="حذف هذا السطر"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {metrics.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              لا توجد بيانات. اضغط "إضافة يوم جديد" لإضافة سجل جديد.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
