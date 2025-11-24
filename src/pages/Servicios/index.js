import { useState, useEffect, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import * as HiIcons from "react-icons/hi";
import * as FaIcons from "react-icons/fa";
import * as VscIcons from "react-icons/vsc";
import * as XLSX from "xlsx";
import TableLavados from "../../components/TableLavados";
import AuthContext from "../../context/authContext";
import { MdPriceChange } from "react-icons/md";
import { findLavados } from "../../services/washService";
import { saveAs } from "file-saver";
import './styles.css'
import Swal from "sweetalert2";

export default function Servicios() {
  const { user } = useContext(AuthContext);
  const [washes, setWashes] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [filterDate, setFilterDate] = useState({
    initialDate: null,
    finalDate: null,
  });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const refTable = useRef();
  const [typeFillDate, setTypeFillDate] = useState('');

  useEffect(() => {
    getAllWashes();
  }, []);

  const getAllWashes = () => {
    setLoading(true)
    findLavados()
      .then(({ data }) => {
        setWashes(data);
        setSuggestions(data);
        setLoading(false)
      })
  };

  const handleChangeFilterDate = (e) => {
    const { id, value } = e.target;
    setFilterDate({
      ...filterDate,
      [id]: value,
    });
  };

  const handleFilterDate = () => {
    if(filterDate.finalDate !== null && filterDate.initialDate !== null){
      const initialDate = new Date(filterDate?.initialDate?.split('-').join('/')).toLocaleDateString();
      const finalDate = new Date(filterDate?.finalDate?.split('-').join('/')).toLocaleDateString();
      const filtered = washes.filter((elem) => {
        const splitDate = new Date(elem.createdAt).toLocaleDateString();
        if (splitDate >= initialDate && splitDate <= finalDate) {
          return elem;
        }
        return 0;
      });
      if(filtered.length > 0) {  
        setSuggestions(filtered)
      } else {
        setSuggestions([])
      }
    }
  }

  const removeFilterDate = () => {
    setFilterDate({
      initialDate: '',
      finalDate: '',
    });
    setTypeFillDate('');
    getAllWashes();
  };

  const searchReturns = (e) => {
    const { value } = e.target
    if(value !== "") {
      const filteredUsers = washes.filter((elem) => {
        if (
          elem.driverName.toLowerCase().includes(value) ||
          elem.plate.toLowerCase().includes(value)
        ) {
          return elem
        }
      })
      if(filteredUsers.length > 0) {
        setSuggestions(filteredUsers)
      } else {
        setSuggestions(washes)
     }
    } else {
      setSuggestions(washes)
    }
    setSearch(value)
  }

  // Función para aplicar estilos a los títulos
  const applyStylesToHeaders = (worksheet, data) => {
    const range = XLSX.utils.decode_range(worksheet["!ref"]);
    const headers = Object.keys(data[0]);

    // Estilos para celdas de encabezado
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cellAddress = XLSX.utils.encode_cell({ r: 0, c: C });
      if (!worksheet[cellAddress]) continue;

      worksheet[cellAddress].s = {
        font: { bold: true },
        alignment: { horizontal: "center" },
        fill: { fgColor: { rgb: "DCE6F1" } }, // Fondo azul claro
      };
    }

    // Ancho dinámico para columnas
    const columnWidths = headers.map((key) => {
      const maxContent = Math.max(
        key.length,
        ...data.map((row) => (row[key] ? row[key].toString().length : 0))
      );
      return { wch: maxContent + 2 };
    });

    worksheet["!cols"] = columnWidths;
  };

  const handleDownload = (data) => {
    // Lógica para exportar la tabla a un Excel
    const filteredData = data.map((item) => {
      const conductor = item?.driverName?.toUpperCase();
      const placa = item?.plate?.toUpperCase();
      const factura = item.bill !== null ? 'Si' : 'No';
      const evidencia = item.evidence !== null ? 'Si' : 'No';
      const createdAt = new Date(item.createdAt).toLocaleString("es-CO");
      const createdBy = item?.createdBy;
      const observations = item?.observations;

      return {
        'Conductor': conductor,
        'Placa': placa,
        'Foto factura': factura,
        'Vídeo evidencia': evidencia,
        'Fecha creación': createdAt,
        'Creado por': createdBy,
        'Observaciones': observations,
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(filteredData);
    applyStylesToHeaders(worksheet, filteredData);

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Datos");

    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array", cellStyles: true });
    const dataBlob = new Blob([excelBuffer], { type: "application/octet-stream" });

    const filename = `lavados_Reporte ${new Date().getDate()}-${new Date().getMonth() + 1}-${new Date().getFullYear()}`;
    saveAs(dataBlob, `${filename}.xlsx`);
  };

  return (
    <div className="d-flex flex-column container mt-5">
      <div className="d-flex flex-column h-100 gap-2">
        <div className="div-botons justify-content-center mt-2 gap-2 w-100">
          <div className="d-flex flex-row w-100 gap-2">
            <form
              className="position-relative d-flex justify-content-center w-100"
              onSubmit={searchReturns/* findOrder */}
            >
              <input
                type="search"
                value={search}
                className="form-control form-control-sm"
                style={{paddingRight: 35, textTransform:'uppercase'}}
                placeholder="Buscar por solicitante"
                /* onChange={(e) => setSearch(e.target.value)} */
                onChange={(e)=>searchReturns(e)}
              />
              <button
                type="submit"
                className="position-absolute btn btn-sm"
                style={{ right: 0 }}
              >
                  {search?.length ? <FaIcons.FaSearch /> : <VscIcons.VscDebugRestart />}
              </button>
            </form>
            <div class="btn-group">
              <button
                type="button"
                class="btn btn-sm btn-primary dropdown-toggle dropdown-toggle-split"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                <FaIcons.FaFilter className="me-2"/>
                <span class="visually-hidden">Toggle Dropdown</span>
              </button>
              <ul class="dropdown-menu p-0 m-0">
                {/* <label className="d-flex w-100 text-primary fw-bold ms-2">Tipo de filtro:</label> */} 
                <li className="d-flex flex-row gap-2 mb-1 mt-2">
                  <input
                    id="initialDate"
                    type="date"
                    value={filterDate.initialDate}
                    className="form-control form-control-sm ms-2"
                    max={(filterDate.finalDate !== null) ? filterDate.finalDate : new Date().toISOString().split("T")[0]}
                    onChange={handleChangeFilterDate}
                  />
                  -
                  <input
                    id="finalDate"
                    type="date"
                    value={filterDate.finalDate}
                    className="form-control form-control-sm me-2"
                    min={filterDate.initialDate}
                    max={new Date().toISOString().split("T")[0]}
                    disabled={filterDate.initialDate === null}
                    onChange={handleChangeFilterDate}
                  />
                  
                </li>
                  <li className="gap-2 d-flex p-1">
                      <button
                        className="btn btn-sm btn-primary w-100"
                        onClick={(e)=>handleFilterDate(e)}
                      >
                        Filtrar
                      </button>
                      <button
                        className="btn btn-sm btn-danger w-100"
                        onClick={removeFilterDate}
                      >
                        Borrar filtro
                      </button>
                  </li>
              </ul>
            </div>
            <button
              title="Descargar Excel"
              className="btn btn-sm btn-success"
              onClick={(e) => handleDownload(suggestions)}
            >
              <FaIcons.FaDownload />
            </button>
          </div> 
          <div className="div-botons">
          {(user.role === 'admin' || user.role === 'usuario' ) &&
            <button
              title="Nuevo pedido"
              className="d-flex align-items-center text-nowrap btn btn-sm btn-primary text-light gap-1 h-100"
              onClick={(e) => navigate("/form")}
            >
              Nueva servicio
              <HiIcons.HiDocumentAdd style={{ width: 15, height: 15 }} />
            </button>
          }
          </div> 
        </div>
        <TableLavados ref={refTable} washes={suggestions} /* getAllOrders={getAllOrders} */ loading={loading} />
      </div>
    </div>
  );
}
